from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

RULES = [
    {
        "id": "nebula-win-powershell-encoded",
        "title": "Encoded PowerShell Execution",
        "description": "Detects encoded or hidden PowerShell execution.",
        "severity": "critical",
        "tactic": "Execution",
        "technique_id": "T1059.001",
        "log_source": "windows_process",
        "conditions": {
            "event.category": "process",
            "process.name": ["powershell.exe", "pwsh.exe"],
            "process.command_line_contains_any": [
                "-EncodedCommand",
                "-enc ",
                "-WindowStyle Hidden",
                "FromBase64String",
            ],
        },
    },
    {
        "id": "nebula-win-lsass-access",
        "title": "Suspicious LSASS Memory Access",
        "description": "Detects possible credential dumping from LSASS.",
        "severity": "critical",
        "tactic": "Credential Access",
        "technique_id": "T1003.001",
        "log_source": "windows_process_access",
        "conditions": {
            "event.category": "process",
            "target.process.name": "lsass.exe",
        },
    },
    {
        "id": "nebula-win-vss-delete",
        "title": "Volume Shadow Copy Deletion",
        "description": "Detects recovery snapshot deletion before ransomware encryption.",
        "severity": "critical",
        "tactic": "Impact",
        "technique_id": "T1490",
        "log_source": "windows_process",
        "conditions": {
            "event.category": "process",
            "process.command_line_contains_any": [
                "vssadmin delete shadows",
                "wmic shadowcopy delete",
                "wbadmin delete catalog",
            ],
        },
    },
    {
        "id": "nebula-cloud-privilege-escalation",
        "title": "Cloud Privilege Escalation Activity",
        "description": "Detects high-risk IAM policy and role changes.",
        "severity": "high",
        "tactic": "Privilege Escalation",
        "technique_id": "T1098",
        "log_source": "cloudtrail",
        "conditions": {
            "event.category": "iam",
            "event.action": [
                "AttachUserPolicy",
                "AttachRolePolicy",
                "PutUserPolicy",
                "CreateAccessKey",
            ],
        },
    },
]


def _get_nested(event: dict[str, Any], path: str) -> Any:
    current: Any = event
    for part in path.split("."):
        if not isinstance(current, dict):
            return None
        current = current.get(part)
    return current


def _matches(event: dict[str, Any], conditions: dict[str, Any]) -> bool:
    for key, expected in conditions.items():
        if key.endswith("_contains_any"):
            field = key.removesuffix("_contains_any")
            actual = _get_nested(event, field)
            if not isinstance(actual, str):
                return False
            if not any(term.lower() in actual.lower() for term in expected):
                return False
            continue

        actual = _get_nested(event, key)
        if isinstance(expected, list):
            if actual not in expected:
                return False
        elif actual != expected:
            return False

    return True


def list_rules() -> list[dict[str, Any]]:
    return [{**rule, "enabled": True} for rule in RULES]


def evaluate_event(event: dict[str, Any]) -> list[dict[str, Any]]:
    matches: list[dict[str, Any]] = []

    for rule in RULES:
        if not _matches(event, rule["conditions"]):
            continue

        host = (
            _get_nested(event, "host.name")
            or _get_nested(event, "source.ip")
            or "unknown"
        )

        matches.append(
            {
                "id": f"det-{uuid4().hex[:12]}",
                "rule": {**rule, "enabled": True},
                "host": host,
                "event_id": event.get("id", f"evt-{uuid4().hex[:12]}"),
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "status": "open",
                "confidence": 0.94 if rule["severity"] == "critical" else 0.86,
            }
        )

    return matches
