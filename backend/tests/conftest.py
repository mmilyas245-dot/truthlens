import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import get_settings
from app.main import create_app


@pytest.fixture
def make_client(monkeypatch):
    def _make(**env):
        for k in ("GEMINI_API_KEY", "BRAVE_API_KEY", "SAFE_BROWSING_API_KEY"):
            monkeypatch.setenv(k, "")
        for k, v in env.items():
            monkeypatch.setenv(k, v)
        get_settings.cache_clear()
        from app.api import routes
        for lim in (routes.image_limiter, routes.fact_limiter, routes.website_limiter):
            lim._hits.clear()
        return TestClient(create_app())
    yield _make
    get_settings.cache_clear()


@pytest.fixture
def client(make_client):
    return make_client()


def png_bytes(size=(64, 64), color=(120, 160, 200), fmt="PNG") -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, format=fmt)
    return buf.getvalue()
