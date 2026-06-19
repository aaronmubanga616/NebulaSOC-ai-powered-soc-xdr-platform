from __future__ import annotations

from time import perf_counter
from typing import Any

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse, Response

from .audit import audit_store
from .config import settings
from .jwt_tools import user_from_authorization
from .rate_limit import rate_limiter


SKIP_AUDIT_PREFIXES = (
    "/docs",
    "/redoc",
    "/openapi.json",
    "/favicon.ico",
)

SKIP_RATE_LIMIT_PREFIXES = (
    "/docs",
    "/redoc",
    "/openapi.json",
    "/favicon.ico",
    "/ws/",
)


def client_ip_from_request(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")

    if forwarded_for:
        return forwarded_for.split(",")[0].strip()

    if request.client:
        return request.client.host

    return "unknown"


def action_from_request(request: Request) -> str:
    path = request.url.path
    method = request.method.upper()

    if "/auth/login" in path:
        return "auth.login"

    if method in {"POST", "PUT", "PATCH", "DELETE"}:
        return "api.write"

    return "api.read"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)

        if not settings.security_headers_enabled:
            return response

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
        response.headers.setdefault("X-XSS-Protection", "0")

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path

        if any(path.startswith(prefix) for prefix in SKIP_RATE_LIMIT_PREFIXES):
            return await call_next(request)

        client_ip = client_ip_from_request(request)
        allowed, remaining, reset_seconds = rate_limiter.check(client_ip)

        if not allowed:
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Rate limit exceeded. Please retry later.",
                    "reset_seconds": reset_seconds,
                },
                headers={
                    "X-RateLimit-Limit": str(settings.rate_limit_requests),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(reset_seconds),
                },
            )

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(settings.rate_limit_requests)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-RateLimit-Reset"] = str(reset_seconds)
        return response


class AuditLogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path

        if any(path.startswith(prefix) for prefix in SKIP_AUDIT_PREFIXES):
            return await call_next(request)

        started = perf_counter()
        status_code = 500

        try:
            response = await call_next(request)
            status_code = response.status_code
            return response
        finally:
            if settings.audit_enabled:
                elapsed_ms = round((perf_counter() - started) * 1000, 2)
                user = user_from_authorization(
                    request.headers.get("authorization")
                )
                actor = str(
                    user.get("email")
                    or user.get("subject")
                    or "anonymous"
                )

                audit_store.add(
                    action=action_from_request(request),
                    actor=actor,
                    path=path,
                    method=request.method.upper(),
                    status_code=status_code,
                    client_ip=client_ip_from_request(request),
                    user_agent=request.headers.get("user-agent"),
                    details={
                        "duration_ms": elapsed_ms,
                        "query": str(request.url.query),
                    },
                )
