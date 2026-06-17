from datetime import datetime, timezone
import hashlib

from fastapi import APIRouter, Depends

from ..core.security import get_current_user
from ..schemas import AssistantRequest, HuntRequest, IOCRequest

router = APIRouter(tags=["operations"])


@router.get("/metrics")
def metrics(_user: dict[str, str] = Depends(get_current_user)) -> dict:
    return {
        "eventsPerSecond": 25992,
        "criticalAlerts": 14,
        "activeIncidents": 7,
        "blockedThreats": 4210,
        "telemetrySources": 8,
        "detectionRules": 247,
        "autoResolvedPercent": 83,
        "aiConfidencePercent": 91,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.post("/hunt")
def run_hunt(
    request: HuntRequest,
    _user: dict[str, str] = Depends(get_current_user),
) -> dict:
    return {
        "query": request.query,
        "matchCount": 5,
        "eventsScanned": 847,
        "hosts": ["WIN-WS-047", "WIN-WS-012", "WIN-SRV-02"],
        "confidence": 0.91,
    }


@router.post("/ioc/lookup")
def lookup_ioc(
    request: IOCRequest,
    _user: dict[str, str] = Depends(get_current_user),
) -> dict:
    digest = int(hashlib.sha256(request.value.encode()).hexdigest()[:4], 16)
    score = 55 + digest % 45
    return {
        "value": request.value,
        "malicious": score >= 75,
        "reputationScore": score,
        "sources": ["Nebula Local Feed", "Community IOC Feed"],
        "firstSeen": "2026-06-03T10:14:00Z",
        "lastSeen": datetime.now(timezone.utc).isoformat(),
    }


@router.post("/assistant/chat")
def assistant_chat(
    request: AssistantRequest,
    _user: dict[str, str] = Depends(get_current_user),
) -> dict:
    lower = request.message.lower()
    if "inc-2847" in lower or "ransomware" in lower:
        answer = (
            "INC-2847 links encoded PowerShell, LSASS access, lateral movement, and shadow-copy deletion. "
            "Recommended immediate actions: isolate WIN-WS-047 and WIN-DC-01, disable affected credentials, "
            "block the observed C2 indicators, and preserve forensic evidence."
        )
    else:
        answer = (
            "I reviewed the current demo telemetry. The highest-priority activity is concentrated around "
            "PowerShell execution, credential access, and suspicious cloud identity activity."
        )
    return {"answer": answer, "confidence": 0.89, "sources": ["alerts", "incidents", "MITRE"]}
