from __future__ import annotations

from collections import deque
from datetime import datetime, timezone
from threading import Lock
from typing import Any
from uuid import uuid4

from .config import settings


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class AuditLogStore:
    def __init__(self) -> None:
        self._events: deque[dict[str, Any]] = deque(
            maxlen=settings.audit_max_events
        )
        self._lock = Lock()

    def add(
        self,
        *,
        action: str,
        actor: str,
        path: str,
        method: str,
        status_code: int,
        client_ip: str,
        user_agent: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        event = {
            "id": f"audit-{uuid4().hex[:12]}",
            "timestamp": utc_now(),
            "action": action,
            "actor": actor,
            "path": path,
            "method": method,
            "status_code": status_code,
            "client_ip": client_ip,
            "user_agent": user_agent,
            "details": details or {},
        }

        with self._lock:
            self._events.appendleft(event)

        return event

    def list(
        self,
        limit: int = 100,
        action: str | None = None,
        actor: str | None = None,
    ) -> list[dict[str, Any]]:
        with self._lock:
            events = list(self._events)

        if action:
            events = [
                event for event in events
                if str(event.get("action", "")).lower() == action.lower()
            ]

        if actor:
            events = [
                event for event in events
                if actor.lower() in str(event.get("actor", "")).lower()
            ]

        return events[:limit]

    def stats(self) -> dict[str, Any]:
        with self._lock:
            events = list(self._events)

        failed = len([event for event in events if int(event["status_code"]) >= 400])
        writes = len([
            event for event in events
            if event["method"] in {"POST", "PUT", "PATCH", "DELETE"}
        ])

        return {
            "total_events": len(events),
            "failed_requests": failed,
            "write_operations": writes,
            "max_events": settings.audit_max_events,
        }

    def clear(self) -> None:
        with self._lock:
            self._events.clear()


audit_store = AuditLogStore()
