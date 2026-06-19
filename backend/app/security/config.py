from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env", override=False)


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class SecuritySettings:
    security_headers_enabled: bool = _as_bool(
        os.getenv("SECURITY_HEADERS_ENABLED"),
        True,
    )
    audit_enabled: bool = _as_bool(os.getenv("AUDIT_ENABLED"), True)
    rate_limit_enabled: bool = _as_bool(os.getenv("RATE_LIMIT_ENABLED"), True)
    rate_limit_requests: int = int(os.getenv("RATE_LIMIT_REQUESTS", "240"))
    rate_limit_window_seconds: int = int(
        os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60")
    )
    audit_max_events: int = int(os.getenv("AUDIT_MAX_EVENTS", "2000"))
    demo_admin_email: str = os.getenv(
        "DEMO_ADMIN_EMAIL",
        "analyst@nebulasoc.com",
    )
    demo_admin_email_alt: str = os.getenv(
        "DEMO_ADMIN_EMAIL_ALT",
        "analyst@nebulasoc.local",
    )


settings = SecuritySettings()
