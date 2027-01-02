"""Application settings, loaded from environment variables / .env (never hard-coded)."""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[1] / ".env", extra="ignore")

    app_env: str = "development"
    log_level: str = "INFO"

    # CORS
    frontend_url: str = ""
    extra_cors_origins: str = ""  # comma separated, e.g. preview deployments
    cors_origin_regex: str = ""  # e.g. https://truthlens-.*\.vercel\.app

    # External services (all optional: missing keys -> clear 503 / "unavailable")
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    langsearch_api_key: str = ""
    brave_api_key: str = ""
    safe_browsing_api_key: str = ""
    hf_api_token: str = ""
    # Image detection
    max_image_size_mb: int = 10
    max_image_pixels: int = 50_000_000
    image_model_id: str = "Organika/sdxl-detector"
    inference_provider: str = "local"  # "local" (transformers) or "hf_api"
    hf_api_base: str = "https://router.huggingface.co/hf-inference/models"
    image_max_concurrency: int = 2

    # Rate limits (requests per minute per client IP)
    rate_limit_image: int = 10
    rate_limit_fact: int = 15
    rate_limit_website: int = 30
    trust_proxy: bool = False  # set true behind Render/Vercel proxies

    @property
    def cors_origins(self) -> list[str]:
        if self.frontend_url.strip():
            origins = [self.frontend_url.rstrip("/")]
        elif self.app_env == "production":
            origins = []
        else:
            origins = ["http://localhost:3000"]
        origins += [o.strip().rstrip("/") for o in self.extra_cors_origins.split(",") if o.strip()]
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
