import os

from tests.conftest import png_bytes


def post(client, data, name="a.png", ctype="image/png"):
    return client.post("/api/v1/image/analyze", files={"file": (name, data, ctype)})


def test_valid_image_returns_explicit_unavailable(client):
    response = post(client, png_bytes())
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "image_detector_unavailable"
    assert "No image classification was made" in response.json()["error"]["message"]


def test_rejects_non_image(client):
    response = post(client, b"not an image")
    assert response.status_code == 400


def test_rejects_oversize(make_client):
    client = make_client(MAX_IMAGE_SIZE_MB="1")
    response = post(client, os.urandom(1_300_000))
    assert response.status_code == 413

