import pytest

from app.schemas.fact import Source
from app.services import fact_service as fs

CLAIM = "The Eiffel Tower is located in Paris, France."


def src(i, domain=None):
    d = domain or f"site{i}.example"
    return Source(title=f"T{i}", url=f"https://{d}/{i}", snippet="s", date=None, domain=d)


def test_validation(client):
    assert client.post("/api/v1/fact/check", json={"claim": "short"}).status_code == 422
    assert client.post("/api/v1/fact/check", json={}).status_code == 422


def test_missing_credentials_returns_503(client):
    r = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "service_unavailable"


def test_pipeline_with_validated_citations(make_client, monkeypatch):
    client = make_client(BRAVE_API_KEY="b", GEMINI_API_KEY="g")

    async def search(q, count=8):
        return [src(1), src(2), src(3)]

    async def judge(claim, sources):
        return {"verdict": "supported", "evidence_strength": "strong", "explanation": "Sources agree.",
                "supporting": [{"source_id": 1, "note": "a"}, {"source_id": 99, "note": "invented"}],
                "contradicting": []}

    monkeypatch.setattr(fs, "brave_search", search)
    monkeypatch.setattr(fs, "gemini_judge", judge)
    res = client.post("/api/v1/fact/check", json={"claim": CLAIM}).json()["result"]
    assert res["verdict"] == "supported"
    assert [e["source"]["url"] for e in res["supporting"]] == ["https://site1.example/1"]  # id 99 dropped
    assert res["evidence_strength"] == "moderate"  # one cited domain cannot be "strong"


def test_uncited_verdict_downgraded():
    r = fs.build_result({"verdict": "contradicted", "evidence_strength": "strong", "explanation": "x",
                         "supporting": [], "contradicting": [{"source_id": 42, "note": "n"}]}, [src(1), src(2)])
    assert r.verdict == "insufficient_evidence" and r.evidence_strength == "low"


def test_garbage_llm_output_is_502():
    with pytest.raises(Exception) as e:
        fs.build_result({"verdict": "banana"}, [src(1)])
    assert getattr(e.value, "status_code", None) == 502


def test_too_few_sources_is_inconclusive(make_client, monkeypatch):
    client = make_client(BRAVE_API_KEY="b", GEMINI_API_KEY="g")

    async def search(q, count=8):
        return [src(1)]

    monkeypatch.setattr(fs, "brave_search", search)
    res = client.post("/api/v1/fact/check", json={"claim": CLAIM}).json()["result"]
    assert res["verdict"] == "insufficient_evidence"


def test_uses_gemini_search_when_brave_key_is_missing(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="g")

    async def search(claim):
        return [src(1), src(2), src(3)]

    async def judge(claim, sources):
        return {"verdict": "supported", "evidence_strength": "moderate", "explanation": "Sources agree.",
                "supporting": [{"source_id": 1, "note": "a"}], "contradicting": []}

    monkeypatch.setattr(fs, "google_search_sources", search)
    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["search_provider"] == "Google Search via Gemini"
    assert result["supporting"][0]["source"]["url"] == "https://site1.example/1"

