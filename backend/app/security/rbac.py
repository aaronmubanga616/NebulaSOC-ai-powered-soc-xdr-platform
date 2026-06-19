from __future__ import annotations

from typing import Iterable

from fastapi import Header, HTTPException, status

from .config import settings
from .jwt_tools import user_from_authorization


ROLE_PERMISSIONS: dict[str, set[str]] = {
    "admin": {
        "security:read",
        "security:audit",
        "alerts:read",
        "alerts:write",
        "incidents:read",
        "incidents:write",
        "detections:read",
        "detections:write",
        "storage:read",
        "ai:use",
    },
    "analyst": {
        "alerts:read",
        "alerts:write",
        "incidents:read",
        "incidents:write",
        "detections:read",
        "storage:read",
        "ai:use",
    },
    "viewer": {
        "alerts:read",
        "incidents:read",
        "detections:read",
        "storage:read",
    },
    "anonymous": set(),
}


def normalize_roles(
    roles: Iterable[str],
    email: str | None = None,
) -> list[str]:
    normalized = [role.lower().strip() for role in roles if role]

    # Demo analyst accounts are treated as admin for the local project.
    if email in {settings.demo_admin_email, settings.demo_admin_email_alt}:
        if "admin" not in normalized:
            normalized.append("admin")

    if not normalized:
        normalized = ["viewer"]

    return normalized


def permissions_for_roles(roles: Iterable[str]) -> list[str]:
    permissions: set[str] = set()

    for role in roles:
        permissions.update(ROLE_PERMISSIONS.get(role.lower(), set()))

    return sorted(permissions)


async def current_security_principal(
    authorization: str | None = Header(default=None),
) -> dict[str, object]:
    user = user_from_authorization(authorization)
    roles = normalize_roles(
        user.get("roles", []),
        user.get("email"),
    )
    permissions = permissions_for_roles(roles)

    return {
        "authenticated": user["authenticated"],
        "subject": user["subject"],
        "email": user.get("email"),
        "roles": roles,
        "permissions": permissions,
    }


def require_permission(permission: str):
    async def dependency(
        principal: dict[str, object] = Header(default=None),
    ) -> dict[str, object]:
        # This function is intentionally not wired globally yet. It is ready
        # for later endpoint-by-endpoint enforcement.
        permissions = principal.get("permissions", []) if isinstance(principal, dict) else []

        if permission not in permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing permission: {permission}",
            )

        return principal

    return dependency
