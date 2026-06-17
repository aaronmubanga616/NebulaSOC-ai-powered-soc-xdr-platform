from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class TelemetrySource(str, Enum):
    sysmon = "sysmon"
    windows_event = "windows_event"
    auditd = "auditd"
    zeek = "zeek"
    suricata = "suricata"
    cloudtrail = "cloudtrail"
    kubernetes_audit = "kubernetes_audit"
    firewall = "firewall"


class RawEventRequest(BaseModel):
    source: TelemetrySource
    event: dict[str, Any] = Field(
        ...,
        description="Raw source event to normalize into an ECS-like document.",
    )


class BatchEventRequest(BaseModel):
    events: list[RawEventRequest] = Field(
        ...,
        min_length=1,
        max_length=500,
    )
