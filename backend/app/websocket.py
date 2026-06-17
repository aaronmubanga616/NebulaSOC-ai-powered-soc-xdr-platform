import asyncio
import random
from datetime import datetime, timezone

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from .data import ALERTS, next_alert_id
from .schemas import Alert

router = APIRouter()

TEMPLATES = [
    ("Encoded PowerShell detected", "Sysmon", "critical", "T1059.001", "WIN-WS-047"),
    ("Suspicious IAM privilege escalation", "CloudTrail", "high", "T1078", "aws-prod-account"),
    ("C2 beacon timing pattern", "Suricata", "high", "T1071.001", "10.0.2.88"),
    ("Privileged Kubernetes pod created", "K8s Audit", "medium", "T1610", "k8s-prod-node3"),
]


@router.websocket("/ws/alerts")
async def alert_stream(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            title, source, severity, mitre, host = random.choice(TEMPLATES)
            alert = Alert(
                id=next_alert_id(),
                title=title,
                source=source,
                severity=severity,
                mitreTechnique=mitre,
                createdAt=datetime.now(timezone.utc),
                status=random.choice(["open", "investigating"]),
                host=host,
                description=f"Simulated live detection generated from {source} telemetry.",
            )
            ALERTS.insert(0, alert)
            del ALERTS[200:]
            await websocket.send_json(alert.model_dump(mode="json"))
            await asyncio.sleep(3)
    except WebSocketDisconnect:
        return
