from typing import Literal

from pydantic import BaseModel, Field, field_validator

Verdict = Literal["supported", "contradicted", "misleading", "insufficient_evidence"]
Strength = Literal["low", "moderate", "strong"]


class FactRequest(BaseModel):
    claim: str = Field(min_length=10, max_length=1000)

    @field_validator("claim")
    @classmethod
    def clean(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 10:
            raise ValueError("Claim is too short to investigate.")
        return v


class Source(BaseModel):
    title: str
    url: str
    snippet: str
    date: str | None = None
    domain: str


class EvidenceItem(BaseModel):
    source: Source
    note: str


class FactResult(BaseModel):
    verdict: Verdict
    evidence_strength: Strength
    explanation: str  # AI interpretation of the retrieved evidence
    supporting: list[EvidenceItem]
    contradicting: list[EvidenceItem]
    sources_considered: list[Source]
    search_provider: str
    limitations: list[str]
