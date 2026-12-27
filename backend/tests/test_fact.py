from app.services import fact_service as fs
from app.utils.errors import AppError

CLAIM = "The Eiffel Tower is located in Paris, France."


def test_validation(client):
    assert client.post("/api/v1/fact/check", json={"claim": "short"}).status_code == 422
    assert client.post("/api/v1/fact/check", json={}).status_code == 422


def test_missing_credentials_returns_503(client):
    r = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "service_unavailable"


def test_gemini_only_result_and_no_citations(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim):
        assert claim == CLAIM
        return {"verdict": "supported", "confidence": "strong", "explanation": "It is in Paris."}

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 200
    result = response.json()["result"]
    assert result["verdict"] == "supported"
    assert result["analysis_basis"].startswith("Gemini model knowledge only")
    assert "sources" not in result and "citations" not in result


def test_invalid_structured_response_returns_502(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim):
        return {"verdict": "made-up", "explanation": "x"}

    monkeypatch.setattr(fs, "gemini_judge", judge)
    assert client.post("/api/v1/fact/check", json={"claim": CLAIM}).status_code == 502


def test_quota_errors_are_429(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim):
        raise AppError(429, "gemini_rate_limited", "Quota reached.")

    monkeypatch.setattr(fs, "gemini_judge", judge)
    assert client.post("/api/v1/fact/check", json={"claim": CLAIM}).status_code == 429


def test_invalid_key_is_sanitized(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    async def judge(claim):
        raise AppError(503, "gemini_configuration_error", "Check private settings.")

    monkeypatch.setattr(fs, "gemini_judge", judge)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 503
    assert "configured" not in response.text


def test_gemini_503_is_returned_as_service_unavailable(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    class ProviderError(Exception):
        code = 503

    def fail_client(**kwargs):
        raise ProviderError("provider unavailable")

    monkeypatch.setattr(fs.genai, "Client", fail_client)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "gemini_temporarily_unavailable"


def test_gemini_504_is_returned_as_gateway_timeout(make_client, monkeypatch):
    client = make_client(GEMINI_API_KEY="configured")

    class ProviderError(Exception):
        code = 504

    def fail_client(**kwargs):
        raise ProviderError("provider deadline exceeded")

    monkeypatch.setattr(fs.genai, "Client", fail_client)
    response = client.post("/api/v1/fact/check", json={"claim": CLAIM})
    assert response.status_code == 504
    assert response.json()["error"]["code"] == "gemini_timeout"



