import time
from typing import Any

from fastapi import Request


def ok(request: Request, result: Any) -> dict[str, Any]:
    started = getattr(request.state, "start", time.perf_counter())
    return {
        "status": "success",
        "request_id": getattr(request.state, "request_id", "unknown"),
        "result": result,
        "processing_time_ms": int((time.perf_counter() - started) * 1000),
    }


def error_body(request_id: str, code: str, message: str, details: Any = None) -> dict[str, Any]:
    body: dict[str, Any] = {
        "status": "error",
        "request_id": request_id,
        "error": {"code": code, "message": message},
    }
    if details is not None:
        body["error"]["details"] = details
    return body
