from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, Field, field_validator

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


class SearchEvidence(BaseModel):
    source_id: int = Field(ge=1, le=5)
    title: str = Field(min_length=1, max_length=300)
    url: AnyHttpUrl
    text: str = Field(min_length=1, max_length=1800)


class FactEvidenceRequest(FactRequest):
    sources: list[SearchEvidence] = Field(min_length=1, max_length=5)


class FactSource(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    url: AnyHttpUrl
    note: str = Field(min_length=1, max_length=400)
    stance: Literal["supporting", "contradicting"]


class FactResult(BaseModel):
    verdict: Verdict
    confidence: Confidence
    explanation: str
    analysis_basis: str
    limitations: list[str]
    sources: list[FactSource] = Field(default_factory=list)
