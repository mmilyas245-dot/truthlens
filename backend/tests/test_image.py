import os

from app.services import image_service as imgs
from tests.conftest import png_bytes


class Fake:
    model_id = "fake/model"

    def __init__(self, ai):
        self.ai = ai

    def predict(self, img):
        return [{"label": "artificial", "score": self.ai}, {"label": "human", "score": 1 - self.ai}]


def post(client, data, name="a.png", ctype="image/png"):
    return client.post("/api/v1/image/analyze", files={"file": (name, data, ctype)})


def test_classifications(client, monkeypatch):
    for score, expected in [(0.95, "likely_ai"), (0.7, "possible_manipulation"), (0.1, "inconclusive"), (0.5, "inconclusive")]:
        monkeypatch.setattr(imgs, "get_classifier", lambda s=score: Fake(s))
        r = post(client, png_bytes())  # 64px image: small, so "no strong indicators" is withheld
        assert r.status_code == 200, r.text
        assert r.json()["result"]["classification"] == expected
    monkeypatch.setattr(imgs, "get_classifier", lambda: Fake(0.1))
    assert post(client, png_bytes((300, 300))).json()["result"]["classification"] == "no_strong_indicators"


def test_result_shape(client, monkeypatch):
    monkeypatch.setattr(imgs, "get_classifier", lambda: Fake(0.9))
    body = post(client, png_bytes()).json()
    assert body["status"] == "success" and body["request_id"] and "processing_time_ms" in body
    r = body["result"]
    assert r["image"]["format"] == "PNG" and r["limitations"] and r["ai_score"] == 0.9


def test_ai_metadata_is_strong_signal(client, monkeypatch):
    from PIL import Image, PngImagePlugin
    import io
    info = PngImagePlugin.PngInfo()
    info.add_text("parameters", "a cat, Steps: 20, Sampler: Euler")
    buf = io.BytesIO()
    Image.new("RGB", (300, 300)).save(buf, "PNG", pnginfo=info)
    monkeypatch.setattr(imgs, "get_classifier", lambda: Fake(0.1))
    assert post(client, buf.getvalue()).json()["result"]["classification"] == "likely_ai"


def test_rejects_non_image(client):
    r = post(client, b"just text, not an image", "x.png")
    assert r.status_code == 400 and r.json()["error"]["code"] == "invalid_image"


def test_rejects_gif_even_if_labelled_png(client):
    r = post(client, png_bytes(fmt="GIF"), "x.png", "image/png")
    assert r.status_code == 415


def test_rejects_tiny_and_empty(client):
    assert post(client, png_bytes((8, 8))).status_code == 400
    assert post(client, b"").status_code == 400


def test_rejects_oversize(make_client):
    client = make_client(MAX_IMAGE_SIZE_MB="1")
    r = post(client, os.urandom(1_300_000))
    assert r.status_code == 413


def test_missing_file_is_422(client):
    assert client.post("/api/v1/image/analyze").status_code == 422


def test_model_unavailable_is_503(client):
    imgs.get_classifier.cache_clear()
    try:
        import transformers  # noqa: F401
        return  # model could genuinely load; nothing to assert
    except ImportError:
        pass
    r = post(client, png_bytes())
    assert r.status_code == 503
