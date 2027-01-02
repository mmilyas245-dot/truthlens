import hashlib
import hmac

from fastapi import APIRouter, Depends, File, Request, UploadFile
from pydantic import ValidationError

from app.config import get_settings
from app.schemas.common import Envelope
from app.schemas.fact import FactEvidenceRequest, FactRequest, FactResult
from app.schemas.image import ImageResult
from app.schemas.website import WebsiteRequest, WebsiteResult
from app.services import fact_service, image_service, website_service
from app.utils.errors import AppError
from app.utils.ratelimit import RateLimiter
from app.utils.responses import ok

router = APIRouter(prefix="/api/v1")

image_limiter = RateLimiter(lambda: get_settings().rate_limit_image)
fact_limiter = RateLimiter(lambda: get_settings().rate_limit_fact)
website_limiter = RateLimiter(lambda: get_settings().rate_limit_website)


@router.post("/image/analyze", response_model=Envelope[ImageResult], dependencies=[Depends(image_limiter)])
async def analyze_image(request: Request, file: UploadFile = File(...)):
    max_bytes = get_settings().max_image_size_mb * 1024 * 1024
    declared = request.headers.get("content-length", "")
    if declared.isdigit() and int(declared) > max_bytes + 1_048_576:
        raise AppError(413, "file_too_large", f"The image is larger than {get_settings().max_image_size_mb} MB.")
    data = await file.read(max_bytes + 1)  # bounded read
    await file.close()
    if len(data) > max_bytes:
        raise AppError(413, "file_too_large", f"The image is larger than {get_settings().max_image_size_mb} MB.")
    if not data:
        raise AppError(400, "empty_file", "The uploaded file is empty.")
    return ok(request, await image_service.analyze(data))


@router.post("/fact/check", response_model=Envelope[FactResult], dependencies=[Depends(fact_limiter)])
async def check_fact(request: Request, body: FactRequest):
    return ok(request, await fact_service.check_claim(body.claim))


@router.post("/fact/check/evidence", response_model=Envelope[FactResult], dependencies=[Depends(fact_limiter)])
async def check_fact_with_evidence(request: Request):
    settings = get_settings()
    if not settings.langsearch_api_key:
        raise AppError(503, "evidence_bridge_unconfigured", "The server-to-server evidence bridge is not configured.")

    raw_body = await request.body()
    supplied_signature = request.headers.get("x-truthlens-signature", "")
    expected_signature = hmac.new(settings.langsearch_api_key.encode(), raw_body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(supplied_signature, expected_signature):
        raise AppError(401, "invalid_evidence_signature", "The search evidence could not be authenticated.")

    try:
        body = FactEvidenceRequest.model_validate_json(raw_body)
    except ValidationError as exc:
        fields = sorted({".".join(str(part) for part in error["loc"]) for error in exc.errors()})
        raise AppError(422, "validation_error", "The evidence request was invalid.", {"fields": fields}) from exc
    return ok(request, await fact_service.check_claim_with_sources(body.claim, body.sources))


@router.post("/website/check", response_model=Envelope[WebsiteResult], dependencies=[Depends(website_limiter)])
async def check_website(request: Request, body: WebsiteRequest):
    return ok(request, await website_service.check_website(body.url))
