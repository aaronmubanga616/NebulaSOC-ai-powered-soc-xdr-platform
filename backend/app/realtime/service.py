from __future__ import annotations

import asyncio
from collections import deque
from datetime import datetime, timezone
from threading import Lock
from typing import Any
from uuid import uuid4

from .hub import realtime_hub

SEVERITY_ORDER = {
    "critical": 5,
    "high": 4,
    "medium": 3,
    "low": 2,
    "info": 1,
    "unknown": 1,
}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_nested(document: dict[str, Any], path: str, default: Any = None) -> Any:
    current: Any = document

    for part in path.split("."):
        if not isinstance(current, dict):
            return default

        current = current.get(part)

        if current is None:
            return default

    return current


def as_text(value: Any, default: str = "unknown") -> str:
    if value is None or value == "":
        return default
    return str(value)


class RealtimeService:
    def __init__(self, max_items: int = 1000) -> None:
        self._events: deque[dict[str, Any]] = deque(maxlen=max_items)
        self._alerts: deque[dict[str, Any]] = deque(maxlen=max_items)
        self._lock = Lock()

    def _remember_event(self, envelope: dict[str, Any]) -> None:
        with self._lock:
            self._events.appendleft(envelope)

    def _remember_alert(self, alert: dict[str, Any]) -> None:
        with self._lock:
            self._alerts.appendleft(alert)

    async def publish(self, envelope: dict[str, Any]) -> dict[str, Any]:
        self._remember_event(envelope)

        if envelope.get("type") in {
            "alert.created",
            "incident.updated",
            "telemetry.ingested",
        }:
            await realtime_hub.broadcast(envelope)

        return envelope

    def list_events(self, limit: int = 100) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._events)[:limit]

    def list_alerts(self, limit: int = 100) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._alerts)[:limit]

    def update_alert_status(
        self,
        alert_id: str,
        status: str,
    ) -> dict[str, Any] | None:
        with self._lock:
            for alert in self._alerts:
                if alert.get("id") == alert_id:
                    alert["status"] = status
                    alert["updated_at"] = utc_now()
                    return dict(alert)

        return None

    def stats(self) -> dict[str, Any]:
        with self._lock:
            alerts = list(self._alerts)
            events = list(self._events)

        critical = len(
            [
                alert for alert in alerts
                if alert.get("severity") == "critical"
            ]
        )

        high = len(
            [
                alert for alert in alerts
                if alert.get("severity") == "high"
            ]
        )

        open_alerts = len(
            [
                alert for alert in alerts
                if alert.get("status") == "open"
            ]
        )

        return {
            "events": len(events),
            "alerts": len(alerts),
            "open_alerts": open_alerts,
            "critical_alerts": critical,
            "high_alerts": high,
            "websocket_clients": realtime_hub.connection_count,
        }

    async def publish_ingestion_result(
        self,
        normalized: dict[str, Any],
        detections: list[dict[str, Any]],
        incidents: list[dict[str, Any]],
        persistence: dict[str, Any] | None = None,
    ) -> None:
        event_id = as_text(normalized.get("id"), f"evt-{uuid4().hex[:10]}")
        source = as_text(get_nested(normalized, "event.module"))
        host = as_text(
            get_nested(normalized, "host.name")
            or get_nested(normalized, "source.ip")
        )
        action = as_text(get_nested(normalized, "event.action"), "event")

        telemetry_envelope = {
            "id": f"rt-{uuid4().hex[:12]}",
            "type": "telemetry.ingested",
            "timestamp": utc_now(),
            "severity": "info",
            "title": f"{source} {action}",
            "summary": f"Normalized telemetry event from {host}.",
            "source": source,
            "event_id": event_id,
            "host": host,
            "status": "processed",
            "payload": {
                "normalized": normalized,
                "detections": detections,
                "incidents": incidents,
                "persistence": persistence,
            },
        }

        await self.publish(telemetry_envelope)

        for detection in detections:
            rule = detection.get("rule", {})
            severity = as_text(rule.get("severity"), "medium")
            technique_id = as_text(rule.get("technique_id"), "unknown")
            tactic = as_text(rule.get("tactic"), "Unknown")
            title = as_text(rule.get("title"), "Security detection")

            alert = {
                "id": f"alert-{uuid4().hex[:12]}",
                "type": "alert.created",
                "timestamp": utc_now(),
                "updated_at": utc_now(),
                "severity": severity,
                "title": title,
                "summary": f"{title} mapped to {technique_id} ({tactic}).",
                "source": source,
                "event_id": event_id,
                "host": host,
                "status": "open",
                "technique_id": technique_id,
                "tactic": tactic,
                "payload": {
                    "detection": detection,
                    "normalized": normalized,
                },
            }

            self._remember_alert(alert)
            await self.publish(alert)

        for incident in incidents:
            incident_envelope = {
                "id": f"rt-{uuid4().hex[:12]}",
                "type": "incident.updated",
                "timestamp": utc_now(),
                "severity": as_text(incident.get("severity"), "medium"),
                "title": as_text(incident.get("title"), "Incident updated"),
                "summary": as_text(incident.get("summary"), "Incident updated."),
                "source": "correlation",
                "incident_id": incident.get("id"),
                "status": incident.get("status", "open"),
                "risk_score": incident.get("risk_score", 0),
                "payload": {
                    "incident": incident,
                },
            }

            await self.publish(incident_envelope)

    async def demo_alert(self) -> dict[str, Any]:
        alert = {
            "id": f"alert-{uuid4().hex[:12]}",
            "type": "alert.created",
            "timestamp": utc_now(),
            "updated_at": utc_now(),
            "severity": "high",
            "title": "Demo realtime suspicious PowerShell alert",
            "summary": "Synthetic realtime alert generated for WebSocket testing.",
            "source": "demo",
            "event_id": f"evt-{uuid4().hex[:10]}",
            "host": "WIN-DEMO-01",
            "status": "open",
            "technique_id": "T1059.001",
            "tactic": "Execution",
            "payload": {
                "demo": True,
            },
        }

        self._remember_alert(alert)
        await self.publish(alert)
        return alert


realtime_service = RealtimeService()
