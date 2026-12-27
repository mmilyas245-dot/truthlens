from typing import Literal

from pydantic import BaseModel, Field, field_validator

Verdict = Literal["supported", "contradicted", "misleading", "insufficient_evidence"]
Confidence = Literal["low", "moderate", "strong"]


class FactRequest(BaseModel):
    claim: str = Field(min_length=10, max_length=1000)

    @field_validator("claim")
    @classmethod
    def clean(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 10:
            raise ValueError("Claim is too short to analyze.")
        return value


class FactResult(BaseModel):
    verdict: Verdict
    confidence: Confidence
    explanation: str
    analysis_basis: str
    limitations: list[str]

