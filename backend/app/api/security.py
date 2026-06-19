from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query

from app.security.audit import audit_store
from app.security.config import settings
from app.security.rbac import (
    ROLE_PERMISSIONS,
    current_security_principal,
    permissions_for_roles,
)

router = APIRouter()


@router.get("/health")
async def security_health() -> dict[str, Any]:
    return {
        "status": "healthy",
        "security_headers_enabled": settings.security_headers_enabled,
        "audit_enabled": settings.audit_enabled,
        "rate_limit_enabled": settings.rate_limit_enabled,
        "rate_limit_requests": settings.rate_limit_requests,
        "rate_limit_window_seconds": settings.rate_limit_window_seconds,
        "audit": audit_store.stats(),
    }


@router.get("/me")
async def security_me(
    principal: dict[str, object] = Depends(current_security_principal),
) -> dict[str, object]:
    return principal


@router.get("/roles")
async def security_roles() -> dict[str, Any]:
    return {
        "roles": [
            {
                "name": role,
                "permissions": sorted(permissions),
            }
            for role, permissions in ROLE_PERMISSIONS.items()
        ],
    }


@router.get("/audit")
async def security_audit(
    limit: int = Query(default=100, ge=1, le=500),
    action: str | None = Query(default=None),
    actor: str | None = Query(default=None),
) -> dict[str, Any]:
    items = audit_store.list(
        limit=limit,
        action=action,
        actor=actor,
    )

    return {
        "items": items,
        "total": len(items),
        "stats": audit_store.stats(),
    }


@router.post("/audit/clear")
async def clear_audit_log() -> dict[str, Any]:
    audit_store.clear()

    return {
        "cleared": True,
    }


@router.post("/rbac/check")
async def rbac_check(
    permission: str,
    principal: dict[str, object] = Depends(current_security_principal),
) -> dict[str, Any]:
    permissions = principal.get("permissions", [])

    return {
        "permission": permission,
        "allowed": permission in permissions,
        "principal": principal,
    }


@router.get("/policies")
async def security_policies() -> dict[str, Any]:
    return {
        "policies": [
            {
                "name": "Rate limiting",
                "status": "enabled" if settings.rate_limit_enabled else "disabled",
                "details": f"{settings.rate_limit_requests} requests per {settings.rate_limit_window_seconds} seconds per client IP.",
            },
            {
                "name": "Audit logging",
                "status": "enabled" if settings.audit_enabled else "disabled",
                "details": "API read/write operations are recorded in an in-memory audit log.",
            },
            {
                "name": "Security headers",
                "status": "enabled" if settings.security_headers_enabled else "disabled",
                "details": "Adds defensive HTTP response headers.",
            },
            {
                "name": "RBAC roles",
                "status": "available",
                "details": "Admin, analyst, viewer, and anonymous role models are available for endpoint enforcement.",
            },
        ],
    }
