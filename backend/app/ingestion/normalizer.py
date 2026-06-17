from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from .models import TelemetrySource


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _first(data: dict[str, Any], *keys: str, default: Any = None) -> Any:
    for key in keys:
        value = data.get(key)
        if value not in (None, ""):
            return value
    return default


def _base(source: TelemetrySource, raw: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": f"evt-{uuid4().hex[:16]}",
        "@timestamp": _first(
            raw,
            "@timestamp",
            "timestamp",
            "time",
            "eventTime",
            default=_now(),
        ),
        "event": {
            "kind": "event",
            "module": source.value,
            "dataset": f"nebula.{source.value}",
            "original": raw,
        },
        "observer": {
            "product": "NebulaSOC",
            "type": "collector",
        },
        "tags": ["normalized", source.value],
    }


def _sysmon(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.sysmon, raw)
    event["event"].update(
        {
            "category": "process",
            "type": ["start"],
            "code": str(_first(raw, "EventID", "event_id", default="1")),
            "action": "process-start",
        }
    )
    event["host"] = {"name": _first(raw, "Computer", "host", default="unknown")}
    event["user"] = {"name": _first(raw, "User", "user", default="unknown")}
    event["process"] = {
        "name": _first(raw, "Image", "process_name", default="unknown")
        .replace("\\", "/")
        .split("/")[-1],
        "executable": _first(raw, "Image", "executable", default=""),
        "command_line": _first(raw, "CommandLine", "command_line", default=""),
        "pid": _first(raw, "ProcessId", "pid"),
        "parent": {
            "name": _first(raw, "ParentImage", "parent_process", default="")
            .replace("\\", "/")
            .split("/")[-1],
            "pid": _first(raw, "ParentProcessId", "parent_pid"),
        },
    }
    return event


def _windows_event(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.windows_event, raw)
    event["event"].update(
        {
            "category": _first(raw, "category", default="authentication"),
            "code": str(_first(raw, "EventID", "event_id", default="unknown")),
            "action": _first(raw, "action", default="windows-event"),
            "outcome": _first(raw, "outcome", default="unknown"),
        }
    )
    event["host"] = {"name": _first(raw, "Computer", "host", default="unknown")}
    event["user"] = {"name": _first(raw, "TargetUserName", "user", default="unknown")}
    event["source"] = {
        "ip": _first(raw, "IpAddress", "source_ip", default="0.0.0.0")
    }
    return event


def _auditd(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.auditd, raw)
    event["event"].update(
        {
            "category": "process",
            "action": _first(raw, "type", "action", default="syscall"),
            "outcome": _first(raw, "result", "outcome", default="unknown"),
        }
    )
    event["host"] = {"name": _first(raw, "node", "host", default="unknown")}
    event["user"] = {"id": str(_first(raw, "uid", "user_id", default="unknown"))}
    event["process"] = {
        "name": _first(raw, "comm", "process_name", default="unknown"),
        "executable": _first(raw, "exe", "executable", default=""),
        "pid": _first(raw, "pid"),
        "command_line": _first(raw, "cmdline", "command_line", default=""),
    }
    return event


def _zeek(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.zeek, raw)
    event["event"].update(
        {
            "category": "network",
            "type": ["connection"],
            "action": _first(raw, "service", "protocol", default="network-connection"),
        }
    )
    event["source"] = {
        "ip": _first(raw, "id.orig_h", "src_ip", default="0.0.0.0"),
        "port": _first(raw, "id.orig_p", "src_port"),
        "bytes": _first(raw, "orig_bytes", "source_bytes"),
    }
    event["destination"] = {
        "ip": _first(raw, "id.resp_h", "dest_ip", default="0.0.0.0"),
        "port": _first(raw, "id.resp_p", "dest_port"),
        "bytes": _first(raw, "resp_bytes", "destination_bytes"),
    }
    event["network"] = {
        "transport": _first(raw, "proto", "transport", default="unknown"),
        "protocol": _first(raw, "service", "protocol", default="unknown"),
        "community_id": _first(raw, "uid", "community_id"),
    }
    return event


def _suricata(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.suricata, raw)
    alert = raw.get("alert", {}) if isinstance(raw.get("alert"), dict) else {}
    event["event"].update(
        {
            "category": "network",
            "type": ["info"],
            "action": "ids-alert",
            "severity": int(_first(alert, "severity", default=3)),
        }
    )
    event["rule"] = {
        "id": str(_first(alert, "signature_id", default="unknown")),
        "name": _first(alert, "signature", default="Suricata alert"),
        "category": _first(alert, "category", default="unknown"),
    }
    event["source"] = {
        "ip": _first(raw, "src_ip", default="0.0.0.0"),
        "port": _first(raw, "src_port"),
    }
    event["destination"] = {
        "ip": _first(raw, "dest_ip", default="0.0.0.0"),
        "port": _first(raw, "dest_port"),
    }
    event["network"] = {
        "transport": _first(raw, "proto", default="unknown").lower()
    }
    return event


def _cloudtrail(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.cloudtrail, raw)
    action = _first(raw, "eventName", "action", default="unknown")
    iam_actions = {
        "AttachUserPolicy",
        "AttachRolePolicy",
        "PutUserPolicy",
        "CreateAccessKey",
        "UpdateAssumeRolePolicy",
    }
    event["event"].update(
        {
            "category": "iam" if action in iam_actions else "configuration",
            "action": action,
            "provider": _first(raw, "eventSource", default="aws"),
            "outcome": "failure" if raw.get("errorCode") else "success",
        }
    )
    event["cloud"] = {
        "provider": "aws",
        "region": _first(raw, "awsRegion", "region", default="unknown"),
        "account": {
            "id": str(_first(raw, "recipientAccountId", "account_id", default="unknown"))
        },
    }
    event["source"] = {
        "ip": _first(raw, "sourceIPAddress", "source_ip", default="0.0.0.0")
    }
    identity = raw.get("userIdentity", {})
    event["user"] = {
        "name": _first(identity, "userName", "principalId", default="unknown")
        if isinstance(identity, dict)
        else "unknown"
    }
    return event


def _kubernetes(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.kubernetes_audit, raw)
    object_ref = raw.get("objectRef", {})
    user = raw.get("user", {})
    event["event"].update(
        {
            "category": "configuration",
            "action": _first(raw, "verb", default="unknown"),
            "outcome": "success"
            if int(raw.get("responseStatus", {}).get("code", 500)) < 400
            else "failure",
        }
    )
    event["kubernetes"] = {
        "audit_id": _first(raw, "auditID", default="unknown"),
        "namespace": _first(object_ref, "namespace", default="default")
        if isinstance(object_ref, dict)
        else "default",
        "resource": _first(object_ref, "resource", default="unknown")
        if isinstance(object_ref, dict)
        else "unknown",
        "name": _first(object_ref, "name", default="unknown")
        if isinstance(object_ref, dict)
        else "unknown",
    }
    event["user"] = {
        "name": _first(user, "username", default="unknown")
        if isinstance(user, dict)
        else "unknown"
    }
    event["source"] = {
        "ip": (raw.get("sourceIPs") or ["0.0.0.0"])[0]
    }
    return event


def _firewall(raw: dict[str, Any]) -> dict[str, Any]:
    event = _base(TelemetrySource.firewall, raw)
    action = str(_first(raw, "action", "decision", default="unknown")).lower()
    event["event"].update(
        {
            "category": "network",
            "type": ["connection", "denied" if action in {"deny", "drop", "blocked"} else "allowed"],
            "action": action,
            "outcome": "failure" if action in {"deny", "drop", "blocked"} else "success",
        }
    )
    event["source"] = {
        "ip": _first(raw, "src_ip", "source_ip", default="0.0.0.0"),
        "port": _first(raw, "src_port", "source_port"),
    }
    event["destination"] = {
        "ip": _first(raw, "dst_ip", "destination_ip", default="0.0.0.0"),
        "port": _first(raw, "dst_port", "destination_port"),
    }
    event["network"] = {
        "transport": str(_first(raw, "protocol", "transport", default="unknown")).lower()
    }
    return event


NORMALIZERS = {
    TelemetrySource.sysmon: _sysmon,
    TelemetrySource.windows_event: _windows_event,
    TelemetrySource.auditd: _auditd,
    TelemetrySource.zeek: _zeek,
    TelemetrySource.suricata: _suricata,
    TelemetrySource.cloudtrail: _cloudtrail,
    TelemetrySource.kubernetes_audit: _kubernetes,
    TelemetrySource.firewall: _firewall,
}


def normalize(source: TelemetrySource, raw: dict[str, Any]) -> dict[str, Any]:
    normalizer = NORMALIZERS[source]
    return normalizer(raw)
