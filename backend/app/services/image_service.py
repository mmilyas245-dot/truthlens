"""Image upload validation for the Gemini-only release.

No calibrated image detector is configured. This endpoint validates uploads and
then returns an explicit unavailable response instead of inventing a score.
"""
import io

from PIL import Image, UnidentifiedImageError

from app.config import get_settings
from app.utils.errors import AppError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MIN_SIDE = 32


def _validate_image(data: bytes) -> None:
    Image.MAX_IMAGE_PIXELS = get_settings().max_image_pixels
    try:
        probe = Image.open(io.BytesIO(data))
        probe.verify()
        image = Image.open(io.BytesIO(data))
        width, height = image.size
        image_format = image.format
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError, Image.DecompressionBombError) as exc:
        raise AppError(400, "invalid_image", "The file is not a valid image or is corrupted.") from exc
    if image_format not in ALLOWED_FORMATS:
        raise AppError(415, "unsupported_format", "Upload a JPG, PNG, or WebP image.")
    if width * height > get_settings().max_image_pixels:
        raise AppError(400, "image_too_large", "The image dimensions are too large to analyze.")
    if min(width, height) < MIN_SIDE:
        raise AppError(400, "image_too_small", f"The image is too small (minimum {MIN_SIDE}px per side).")


async def analyze(data: bytes) -> None:
    _validate_image(data)
    raise AppError(
        503,
        "image_detector_unavailable",
        "TruthLens does not have a calibrated image detector in this Gemini-only release. No image classification was made.",
    )

