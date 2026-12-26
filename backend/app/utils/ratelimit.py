"""Small in-memory sliding-window rate limiter (per client IP, per tool).

In-memory state is per process: fine for a single Render instance. Use Redis
or an API gateway if you scale horizontally. IPs are never persisted or logged.
"""
import time
from collections import defaultdict, deque
from typing import Callable

from fastapi import Request

from app.config import get_settings
from app.utils.errors import AppError


def client_ip(request: Request) -> str:
    if get_settings().trust_proxy:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class RateLimiter:
    def __init__(self, limit: Callable[[], int], window_seconds: int = 60):
        self._limit = limit
        self._window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] > self._window:
            hits.popleft()
        limit = self._limit()
        if len(hits) >= limit:
            retry = max(1, int(self._window - (now - hits[0])))
            raise AppError(
                429, "rate_limited",
                "Too many requests. Please wait a moment and try again.",
                headers={"Retry-After": str(retry)},
            )
        hits.append(now)
        if len(self._hits) > 10_000:  # opportunistic cleanup
            for k in [k for k, v in self._hits.items() if not v or now - v[-1] > self._window]:
                self._hits.pop(k, None)

    async def __call__(self, request: Request) -> None:
        self.check(client_ip(request))
