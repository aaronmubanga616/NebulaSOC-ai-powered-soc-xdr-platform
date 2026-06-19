from __future__ import annotations

import base64
import json
from typing import Any


def _decode_base64url(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def decode_jwt_payload_without_verification(
    token: str,
) -> dict[str, Any]:
    """
    Decode JWT claims without verifying the signature.

    This is used only for audit display and role extraction. Do not use this
    function for cryptographic trust decisions unless your existing auth layer
    already validated the token.
    """
    parts = token.split(".")

    if len(parts) != 3:
        return {}

    try:
        payload = _decode_base64url(parts[1])
        data = json.loads(payload.decode("utf-8"))

        if isinstance(data, dict):
            return data

        return {}
    except Exception:
        return {}


def extract_bearer_token(
    authorization_header: str | None,
) -> str | None:
    if not authorization_header:
        return None

    prefix = "Bearer "

    if not authorization_header.startswith(prefix):
        return None

    token = authorization_header[len(prefix):].strip()
    return token or None


def user_from_authorization(
    authorization_header: str | None,
) -> dict[str, Any]:
    token = extract_bearer_token(authorization_header)

    if not token:
        return {
            "authenticated": False,
            "subject": "anonymous",
            "email": None,
            "roles": ["anonymous"],
        }

    claims = decode_jwt_payload_without_verification(token)

    email = (
        claims.get("email")
        or claims.get("sub")
        or claims.get("username")
        or claims.get("preferred_username")
    )

    raw_roles = claims.get("roles") or claims.get("role") or claims.get("scopes")

    if isinstance(raw_roles, str):
        roles = [item.strip() for item in raw_roles.replace(",", " ").split() if item.strip()]
    elif isinstance(raw_roles, list):
        roles = [str(item) for item in raw_roles]
    else:
        roles = []

    if not roles:
        roles = ["analyst"]

    return {
        "authenticated": True,
        "subject": str(claims.get("sub") or email or "authenticated-user"),
        "email": str(email) if email else None,
        "roles": roles,
        "claims": claims,
    }
