import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes import router
from app.config import get_settings
from app.utils.errors import AppError
from app.utils.responses import error_body

logger = logging.getLogger("truthlens")


def create_app() -> FastAPI:
    settings = get_settings()
    logging.basicConfig(level=settings.log_level.upper(), format="%(asctime)s %(levelname)s %(name)s %(message)s")
    app = FastAPI(title="TruthLens API", version="1.0.0",
                  docs_url=None if settings.app_env == "production" else "/docs", redoc_url=None)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex or None,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
        expose_headers=["X-Request-ID", "Retry-After"],
    )

    @app.middleware("http")
    async def request_context(request: Request, call_next):
        request.state.request_id = uuid.uuid4().hex
        request.state.start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception as exc:  # noqa: BLE001
            logger.error("unhandled %s on %s", type(exc).__name__, request.url.path)
            response = JSONResponse(
                error_body(request.state.request_id, "internal_error", "Something went wrong on our side."),
                status_code=500)
        response.headers["X-Request-ID"] = request.state.request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        # Log metadata only: never request bodies, uploads, claims or URLs.
        logger.info("%s %s -> %s %dms id=%s", request.method, request.url.path, response.status_code,
                    (time.perf_counter() - request.state.start) * 1000, request.state.request_id)
        return response

    @app.exception_handler(AppError)
    async def app_error(request: Request, exc: AppError):
        return JSONResponse(error_body(request.state.request_id, exc.code, exc.message),
                            status_code=exc.status_code, headers=exc.headers)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        fields = [".".join(str(p) for p in e["loc"][1:]) or "body" for e in exc.errors()]
        return JSONResponse(error_body(request.state.request_id, "validation_error",
                                       "The request was invalid. Please check your input.", fields), status_code=422)

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        return JSONResponse(error_body(getattr(request.state, "request_id", "unknown"), "http_error", str(exc.detail)),
                            status_code=exc.status_code)

    @app.get("/health")
    async def health(request: Request):
        s = get_settings()
        return {
            "status": "ok",
            "request_id": request.state.request_id,
            "services": {  # booleans only: no secrets
                "gemini_configured": bool(s.gemini_api_key),
                "langsearch_evidence_bridge_configured": bool(s.langsearch_api_key),
                "fact_checker_mode": (
                    "gemini_with_signed_langsearch_evidence"
                    if s.gemini_api_key and s.langsearch_api_key
                    else "gemini_model_knowledge_only"
                ),
                "image_detector_available": False,
                "website_threat_database_configured": False,
                "website_check_mode": "url_heuristics_only",
            },
        }

    app.include_router(router)
    return app


app = create_app()
