import pytest

from app.utils.errors import AppError
from app.utils.ratelimit import RateLimiter


def test_limit_enforced():
    rl = RateLimiter(lambda: 2)
    rl.check("1.1.1.1"); rl.check("1.1.1.1")
    with pytest.raises(AppError) as e:
        rl.check("1.1.1.1")
    assert e.value.status_code == 429 and "Retry-After" in e.value.headers
    rl.check("2.2.2.2")  # other clients unaffected


def test_api_returns_429(make_client):
    client = make_client(RATE_LIMIT_WEBSITE="1")
    from app.api import routes
    routes.website_limiter._hits.clear()
    assert client.post("/api/v1/website/check", json={"url": "https://example.com"}).status_code == 200
    assert client.post("/api/v1/website/check", json={"url": "https://example.com"}).status_code == 429
    routes.website_limiter._hits.clear()
