"""Gemini-only claim analysis. This service does not search the live web."""
import datetime as dt
import json
import logging
from typing import Literal

import httpx
from google import genai
from google.genai import types
from pydantic import BaseModel, Field, ValidationError

from app.config import get_settings
from app.schemas.fact import FactResult
from app.utils.errors import AppError

logger = logging.getLogger("truthlens.fact")

ANALYSIS_BASIS = "Gemini model knowledge only; no live web search or independent source verification was used."
LIMITATIONS = [
    "This is an AI-only assessment from Gemini's stored knowledge, not independent fact verification.",
    "No live web search, external sources, or citations are used. Do not rely on this for recent or changing claims.",
    "The model can be wrong or out of date. Check primary sources independently before sharing or acting on a claim.",
    "The confidence label is the model's self-assessment, not a measured probability or guarantee.",
]

SYSTEM = (
    "You are a careful claim-analysis assistant. You do not have live web access or retrieved sources. "
    "Never claim that you searched the web, checked sources, or independently verified a fact. Never invent "
    "citations, quotes, URLs, or evidence. Use established general knowledge only. For recent, local, disputed, "
    "or time-sensitive claims, and whenever your knowledge is not enough, choose insufficient_evidence. "
    "A supported verdict means the claim matches well-established general knowledge, not that sources were checked. "
    "A contradicted verdict means it conflicts with well-established general knowledge. Misleading means a known "
    "fact is materially missing context. Confidence is only your qualitative self-assessment, not a probability. "
    'Return only JSON with keys verdict, confidence, explanation. verdict must be supported, contradicted, '
    'misleading, or insufficient_evidence. confidence must be low, moderate, or strong. explanation must be '
    "2-4 plain-language sentences, state uncertainty and knowledge limits, and contain no citations or URLs."
)


class _Judgement(BaseModel):
    verdict: Literal["supported", "contradicted", "misleading", "insufficient_evidence"]
    confidence: Literal["low", "moderate", "strong"] = "low"
    explanation: str = Field(min_length=1, max_length=1400)


async def gemini_judge(claim: str) -> dict:
    settings = get_settings()
    prompt = (
        f"Today's date: {dt.date.today().isoformat()}\n\n"
        f"CLAIM TO ANALYZE:\n{claim}\n\n"
        "Analyze this claim using only established general knowledge. If the claim depends on current information "
        "or cannot be checked from that knowledge, say so and choose insufficient_evidence."
    )
    try:
        client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options={"timeout": 40_000},
        )
        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM,
                temperature=0,
                response_mime_type="application/json",
            ),
        )
        return json.loads(response.text or "")
    except Exception as exc:  # SDK error classes differ across supported SDK versions.
        status = getattr(exc, "code", None) or getattr(exc, "status_code", None)
        response = getattr(exc, "response", None)
        status = status or getattr(response, "status_code", None)
        try:
            status = int(status)
        except (TypeError, ValueError):
            status = None
        logger.warning("gemini request failed: %s status=%s", type(exc).__name__, status)
        if status == 429:
            raise AppError(429, "gemini_rate_limited", "Gemini's current request quota was reached. Try again later.") from exc
        if status in (400, 401, 403, 404):
            raise AppError(503, "gemini_configuration_error",
                           "Gemini rejected the configured key or model. Check the private server settings.") from exc
        if status == 503:
            raise AppError(503, "gemini_temporarily_unavailable",
                           "Gemini is temporarily unavailable. Please try again shortly.") from exc
        if status == 504:
            raise AppError(504, "gemini_timeout", "Gemini took too long to respond. Please try again.") from exc
        if isinstance(exc, (httpx.TimeoutException, TimeoutError)):
            raise AppError(504, "gemini_timeout", "Gemini took too long to respond. Please try again.") from exc
        raise AppError(502, "gemini_unavailable", "Gemini could not complete the analysis. Please try again later.") from exc


async def check_claim(claim: str) -> FactResult:
    if not get_settings().gemini_api_key:
        raise AppError(503, "service_unavailable", "Gemini analysis is not configured on this server yet.")
    try:
        raw = await gemini_judge(claim)
        judgement = _Judgement.model_validate(raw)
    except ValidationError as exc:
        logger.warning("gemini returned an invalid structured response")
        raise AppError(502, "gemini_invalid_response", "Gemini returned an unusable analysis. Please try again.") from exc
    except json.JSONDecodeError as exc:
        logger.warning("gemini returned malformed JSON")
        raise AppError(502, "gemini_invalid_response", "Gemini returned an unusable analysis. Please try again.") from exc

    confidence = judgement.confidence if judgement.verdict != "insufficient_evidence" else "low"
    return FactResult(
        verdict=judgement.verdict,
        confidence=confidence,
        explanation=" ".join(judgement.explanation.split()),
        analysis_basis=ANALYSIS_BASIS,
        limitations=LIMITATIONS,
    )

