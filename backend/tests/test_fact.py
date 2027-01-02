from app.services import fact_service as fs
from app.utils.errors import AppError

CLAIM = "The Eiffel Tower is located in Paris, France."


def test_validation(client):
    assert client.post("/api/v1/fact/check", json={"claim": "short"}).status_code == 422
    assert client.post("/api/v1/fact/check", json={}).status_code == 422


def test_missing_credentials_uses_limited_heuristic(client):
    r = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert r.status_code == 200
    result = r.json()["result"]
    assert result["verdict"] == "insufficient_evidence"
    assert "heuristic" in result["analysis_basis"].lower()


def test_arithmetic_fallback_supports_true_statement(client):
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["verdict"] == "supported"
    assert result["confidence"] == "strong"
    assert "arithmetic heuristic" in result["analysis_basis"].lower()


def test_arithmetic_fallback_contradicts_false_statement(client):
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals three."})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["verdict"] == "contradicted"
    assert "calculates 1 + 1 = 2" in result["explanation"]


def test_gemini_model_only_result_has_no_sources(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim, sources=None):
        assert claim == CLAIM
        return {"verdict": "supported", "confidence": "strong", "explanation": "It is in Paris."}

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["verdict"] == "supported"
    assert result["analysis_basis"].startswith("Gemini model knowledge only")
    assert result["sources"] == []


def test_langsearch_source_citation_is_taken_from_provider_result(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured", LANGSEARCH_API_KEY="configured")

    async def search(claim):
        return [fs._SearchSource(
            source_id=1,
            title="Paris tourism office",
            url="https://example.org/paris",
            text="The Eiffel Tower is in Paris.",
        )]

    async def judge(claim, sources=None):
        assert len(sources) == 1
        return {
            "verdict": "supported", "confidence": "strong", "explanation": "The supplied result supports it.",
            "supporting": [{"source_id": 1, "note": "The page says the tower is in Paris."}],
        }

    monkeypatch.setattr(fs, "langsearch_search", search)
    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["sources"] == [{
        "title": "Paris tourism office", "url": "https://example.org/paris", "note": "The page says the tower is in Paris.",
        "stance": "supporting",
    }]


def test_unknown_gemini_source_id_falls_back(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured", LANGSEARCH_API_KEY="configured")

    async def search(claim):
        return [fs._SearchSource(source_id=1, title="Search result", url="https://example.org", text="Page text.")]

    async def judge(claim, sources=None):
        return {
            "verdict": "supported", "confidence": "strong", "explanation": "Unsupported citation.",
            "supporting": [{"source_id": 99, "note": "This source was not returned."}],
        }

    monkeypatch.setattr(fs, "langsearch_search", search)
    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["verdict"] == "supported"
    assert result["sources"] == []
    assert "heuristic" in result["analysis_basis"].lower()


def test_invalid_structured_response_uses_heuristic_fallback(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim, sources=None):
        return {"verdict": "made-up", "explanation": "x"}

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    assert response.json()["result"]["verdict"] == "supported"

def test_quota_error_uses_heuristic_fallback(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim, sources=None):
        raise AppError(429, "gemini_rate_limited", "Quota reached.")

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    assert response.json()["result"]["verdict"] == "supported"


def test_invalid_key_falls_back_without_exposing_configuration(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim, sources=None):
        raise AppError(503, "gemini_configuration_error", "Check private settings.")

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    assert response.json()["result"]["verdict"] == "supported"
    assert "configured" not in response.text


def test_gemini_503_uses_heuristic_fallback(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    class ProviderError(Exception):
        code = 503

    def fail_client(**kwargs):
        raise ProviderError("provider unavailable")

    monkeypatch.setattr(fs.genai, "Client", fail_client)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    assert response.json()["result"]["verdict"] == "supported"


def test_gemini_504_uses_heuristic_fallback(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    class ProviderError(Exception):
        code = 504

    def fail_client(**kwargs):
        raise ProviderError("provider deadline exceeded")

    monkeypatch.setattr(fs.genai, "Client", fail_client)
    response = client.post("/api/v1/fact/check", json={"claim": "One plus one equals two."})
    assert response.status_code == 200
    assert response.json()["result"]["verdict"] == "supported"
