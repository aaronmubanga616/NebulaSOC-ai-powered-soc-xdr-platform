from datetime import datetime, timedelta, timezone
from uuid import uuid4

from .schemas import Alert, Incident
from .core.security import hash_password

DEMO_USERS = {
    "analyst@nebulasoc.com": {
        "email": "analyst@nebulasoc.com",
        "name": "Demo Analyst",
        "role": "analyst",
        "password_hash": hash_password("Nebula123!", bytes.fromhex("00112233445566778899aabbccddeeff")),
    }
}

NOW = datetime.now(timezone.utc)

ALERTS: list[Alert] = [
    Alert(
        id="ALT-9021",
        title="PowerShell encoded command execution",
        source="Sysmon",
        severity="critical",
        mitreTechnique="T1059.001",
        createdAt=NOW - timedelta(seconds=18),
        status="open",
        host="WIN-WS-047",
        description="powershell.exe launched with an encoded command and hidden window flags.",
    ),
    Alert(
        id="ALT-9020",
        title="LSASS memory access",
        source="Windows Event Logs",
        severity="critical",
        mitreTechnique="T1003.001",
        createdAt=NOW - timedelta(minutes=1),
        status="investigating",
        host="WIN-WS-047",
        description="A non-standard process requested access to lsass.exe memory.",
    ),
    Alert(
        id="ALT-9019",
        title="Suspicious CloudTrail API calls",
        source="CloudTrail",
        severity="high",
        mitreTechnique="T1078",
        createdAt=NOW - timedelta(minutes=3),
        status="open",
        host="aws-prod-account",
        description="Privileged IAM calls originated from a new location and user agent.",
    ),
]

INCIDENTS: list[Incident] = [
    Incident(
        id="INC-2847",
        title="Ransomware staging on domain controller",
        severity="critical",
        status="investigating",
        assets=["WIN-WS-047", "WIN-DC-01"],
        alertCount=8,
        mitreTechniques=["T1059.001", "T1003.001", "T1490"],
        updatedAt=NOW - timedelta(minutes=2),
    ),
    Incident(
        id="INC-2843",
        title="Pass-the-Hash lateral movement",
        severity="high",
        status="new",
        assets=["WIN-WS-012", "WIN-SRV-02"],
        alertCount=4,
        mitreTechniques=["T1550.002", "T1021.002"],
        updatedAt=NOW - timedelta(minutes=9),
    ),
]


def next_alert_id() -> str:
    return f"ALT-{uuid4().hex[:8].upper()}"
