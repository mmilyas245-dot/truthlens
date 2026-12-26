from typing import Literal

from pydantic import BaseModel, ConfigDict

ImageClassification = Literal["likely_ai", "possible_manipulation", "no_strong_indicators", "inconclusive"]


class ImageInfo(BaseModel):
    width: int
    height: int
    format: str
    size_bytes: int


class ImageResult(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    classification: ImageClassification
    model_id: str
    model_label: str | None = None
    ai_score: float | None = None  # model confidence for its "AI-generated" label (0-1); NOT P(fake)
    explanation: str
    indicators: list[str]
    metadata: dict[str, str | int | float | None]
    image: ImageInfo
    limitations: list[str]
