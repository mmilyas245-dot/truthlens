"""AI-image analysis: validation, metadata inspection and model inference.

Images are processed entirely in memory (BytesIO) and never written to disk.
"""
import asyncio
import io
import logging
import re
from functools import lru_cache
from typing import Any, Protocol

import httpx
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageFilter, ImageOps, UnidentifiedImageError

from app.config import get_settings
from app.schemas.image import ImageInfo, ImageResult
from app.utils.errors import AppError

logger = logging.getLogger("truthlens.image")

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MIN_SIDE = 32
SMALL_SIDE = 224
AI_SOFTWARE = re.compile(
    r"midjourney|dall[-· ]?e|stable ?diffusion|firefly|comfyui|automatic1111|invokeai|novelai|"
    r"openai|leonardo|imagen|flux|sdxl|ideogram|nightcafe|dreamstudio",
    re.I,
)
AI_PNG_KEYS = {"parameters", "prompt", "workflow", "sd-metadata", "invokeai_metadata", "dream", "comment"}
AI_LABEL = re.compile(r"\b(ai|artificial|fake|synthetic|generated)\b", re.I)

_semaphore: asyncio.Semaphore | None = None


class Classifier(Protocol):
    model_id: str

    def predict(self, img: Image.Image) -> list[dict[str, Any]]: ...


class LocalClassifier:
    def __init__(self, model_id: str):
        self.model_id = model_id
        try:
            from transformers import pipeline  # imported lazily: heavy dependency
        except ImportError as exc:
            raise AppError(503, "service_unavailable",
                           "The image model is not installed on this server.") from exc
        try:
            self._pipe = pipeline("image-classification", model=model_id, top_k=None)
        except Exception as exc:  # noqa: BLE001 - model download/load failure
            logger.error("model load failed: %s", type(exc).__name__)
            raise AppError(503, "service_unavailable", "The image model could not be loaded.") from exc

    def predict(self, img: Image.Image) -> list[dict[str, Any]]:
        return [{"label": str(r["label"]), "score": float(r["score"])} for r in self._pipe(img)]


class HFApiClassifier:
    """Remote inference through the Hugging Face inference API (for hosts too small for PyTorch)."""

    def __init__(self, model_id: str, token: str, base: str):
        if not token:
            raise AppError(503, "service_unavailable",
                           "Image inference is not configured (HF_API_TOKEN is missing).")
        self.model_id, self._token, self._base = model_id, token, base.rstrip("/")

    def predict(self, img: Image.Image) -> list[dict[str, Any]]:
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=95)
        try:
            r = httpx.post(
                f"{self._base}/{self.model_id}",
                content=buf.getvalue(),
                headers={"Authorization": f"Bearer {self._token}", "Content-Type": "image/jpeg"},
                timeout=60,
            )
            r.raise_for_status()
            data = r.json()
        except (httpx.HTTPError, ValueError) as exc:
            logger.error("hf api failed: %s", type(exc).__name__)
            raise AppError(502, "upstream_error", "The image inference service failed. Try again later.") from exc
        if data and isinstance(data[0], list):
            data = data[0]
        return [{"label": str(d["label"]), "score": float(d["score"])} for d in data]


@lru_cache
def get_classifier() -> Classifier:
    s = get_settings()
    if s.inference_provider == "hf_api":
        return HFApiClassifier(s.image_model_id, s.hf_api_token, s.hf_api_base)
    return LocalClassifier(s.image_model_id)


def _open_validated(data: bytes) -> Image.Image:
    max_px = get_settings().max_image_pixels
    Image.MAX_IMAGE_PIXELS = max_px
    try:
        probe = Image.open(io.BytesIO(data))
        probe.verify()
        img = Image.open(io.BytesIO(data))
        fmt = img.format
        w, h = img.size
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise AppError(400, "invalid_image", "The file is not a valid image or is corrupted.") from exc
    if fmt not in ALLOWED_FORMATS:
        raise AppError(415, "unsupported_format", "Unsupported image type. Please upload a JPG, PNG or WebP image.")
    if w * h > max_px:
        raise AppError(400, "image_too_large", "The image dimensions are too large to analyze.")
    if min(w, h) < MIN_SIDE:
        raise AppError(400, "image_too_small", f"The image is too small (minimum {MIN_SIDE}px per side).")
    return img


def extract_metadata(img: Image.Image) -> tuple[dict[str, str | int | float | None], list[str], bool]:
    """Return (metadata, indicators, strong_ai_metadata)."""
    meta: dict[str, str | int | float | None] = {}
    indicators: list[str] = []
    strong = False
    try:
        exif = img.getexif()
    except Exception:  # noqa: BLE001
        exif = {}
    names = {271: "camera_make", 272: "camera_model", 305: "software", 306: "datetime"}
    for tag, name in names.items():
        val = exif.get(tag) if exif else None
        if val:
            meta[name] = str(val)[:100]
    software = str(meta.get("software") or "")
    if software and AI_SOFTWARE.search(software):
        indicators.append(f"Image metadata names a known AI tool in its software field ({software[:60]}).")
        strong = True
    info_keys = {str(k).lower() for k in (img.info or {}).keys()}
    hits = sorted(info_keys & AI_PNG_KEYS)
    if img.format == "PNG" and hits and ({"parameters", "prompt", "workflow", "sd-metadata", "invokeai_metadata"} & set(hits)):
        indicators.append("PNG text chunks contain generation parameters typical of AI image tools.")
        strong = True
    if not exif:
        meta["exif_present"] = "no"
        indicators.append("No camera (EXIF) metadata found. This is common for AI images but also for screenshots "
                          "and images re-saved by social media, so it is only a weak signal.")
    else:
        meta["exif_present"] = "yes"
    meta["c2pa_content_credentials"] = "not checked"
    return meta, indicators, strong


def _sharpness(rgb: Image.Image) -> float:
    histogram = rgb.convert("L").filter(ImageFilter.FIND_EDGES).histogram()
    count = sum(histogram)
    mean = sum(level * amount for level, amount in enumerate(histogram)) / count
    return sum((level - mean) ** 2 * amount for level, amount in enumerate(histogram)) / count


def _ai_probability(preds: list[dict[str, Any]]) -> tuple[float, str]:
    for p in preds:
        label = re.sub(r"[_\-]+", " ", p["label"])
        if AI_LABEL.search(label):
            return float(p["score"]), p["label"]
    # label might be the "other" class only (e.g. real/human): infer from the complement
    if len(preds) == 2:
        top = max(preds, key=lambda p: p["score"])
        other = min(preds, key=lambda p: p["score"])
        if re.search(r"\b(real|human|natural|authentic)\b", re.sub(r"[_\-]+", " ", top["label"]), re.I):
            return float(other["score"]), other["label"]
    raise AppError(502, "upstream_error", "The image model returned labels TruthLens does not recognise.")


LIMITATIONS = [
    "No detector can prove how an image was made. Results are probabilistic and can be wrong in both directions.",
    "The model score is the model's confidence in its own label, not the probability that the image is fake.",
    "Detectors trained on older generators often miss newer ones, and compression, resizing or screenshots can change results.",
    "Metadata can be stripped or forged, and content credentials (C2PA) are not checked.",
]


def classify(score: float, strong_meta: bool, small: bool) -> str:
    # Thresholds are uncalibrated defaults; tune them after evaluating the chosen model on your own data.
    if strong_meta or score >= 0.85:
        return "likely_ai"
    if score >= 0.60:
        return "possible_manipulation"
    if score <= 0.25 and not small:
        return "no_strong_indicators"
    return "inconclusive"


EXPLAIN = {
    "likely_ai": "The model assigned a high score to the AI-generated class{meta}. Treat this as a strong lead, not proof.",
    "possible_manipulation": "The model found some characteristics associated with AI generation or editing, but not decisively.",
    "no_strong_indicators": "The model did not find strong synthetic indicators. This does not prove the image is authentic.",
    "inconclusive": "The evidence is mixed or weak, so TruthLens cannot lean either way.",
}


def analyze_bytes(data: bytes) -> ImageResult:
    img = _open_validated(data)
    fmt, (w, h) = img.format or "?", img.size
    metadata, indicators, strong_meta = extract_metadata(img)
    rgb = ImageOps.exif_transpose(img).convert("RGB")
    metadata["sharpness_laplacian_var"] = round(_sharpness(rgb), 1)
    classifier = get_classifier()
    score, label = _ai_probability(classifier.predict(rgb))
    small = min(w, h) < SMALL_SIDE
    if small:
        indicators.append(f"Small image ({w}x{h}px): detectors are less reliable at low resolution.")
    if score >= 0.60:
        indicators.insert(0, f"Model gave the '{label}' class a score of {score:.0%}.")
    cls = classify(score, strong_meta, small)
    explanation = EXPLAIN[cls].format(meta=" and the file metadata points to an AI tool" if strong_meta else "")
    return ImageResult(
        classification=cls,  # type: ignore[arg-type]
        model_id=classifier.model_id,
        model_label=label,
        ai_score=round(score, 4),
        explanation=explanation,
        indicators=indicators,
        metadata=metadata,
        image=ImageInfo(width=w, height=h, format=fmt, size_bytes=len(data)),
        limitations=LIMITATIONS,
    )


async def analyze(data: bytes) -> ImageResult:
    global _semaphore
    if _semaphore is None:
        _semaphore = asyncio.Semaphore(get_settings().image_max_concurrency)
    async with _semaphore:
        return await run_in_threadpool(analyze_bytes, data)
