from __future__ import annotations

import asyncio
from typing import Any

from fastapi import APIRouter, Query

from app.ingestion.models import BatchEventRequest, RawEventRequest
from app.ingestion.service import ingest
from app.ingestion.store import event_store

router = APIRouter()


@router.get("/health")
async def ingestion_health() -> dict[str, Any]:
    return {
        "status": "healthy",
        "service": "ingestion",
        **event_store.stats(),
    }


@router.get("/stats")
async def ingestion_stats() -> dict[str, Any]:
    return event_store.stats()


@router.get("/events")
async def list_ingested_events(
    limit: int = Query(default=50, ge=1, le=500),
    source: str | None = Query(default=None),
) -> dict[str, Any]:
    items = event_store.list(limit=limit, source=source)
    return {"items": items, "total": len(items)}


@router.post("/events")
async def ingest_event(payload: RawEventRequest) -> dict[str, Any]:
    return await ingest(payload)


@router.post("/batch")
async def ingest_batch(payload: BatchEventRequest) -> dict[str, Any]:
    results = await asyncio.gather(*(ingest(item) for item in payload.events))
    detection_count = sum(len(result["detections"]) for result in results)

    return {
        "accepted": len(results),
        "detections_generated": detection_count,
        "results": results,
    }


@router.get("/samples")
async def ingestion_samples() -> dict[str, Any]:
    return {
        "items": [
            {
                "name": "Sysmon encoded PowerShell",
                "source": "sysmon",
                "event": {
                    "EventID": 1,
                    "Computer": "WIN-WS-047",
                    "User": "CORP\\analyst",
                    "Image": "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
                    "CommandLine": "powershell.exe -WindowStyle Hidden -EncodedCommand SQBFAFgA",
                    "ProcessId": 4812,
                    "ParentImage": "C:\\Windows\\explorer.exe",
                    "ParentProcessId": 992,
                },
            },
            {
                "name": "Suricata malware alert",
                "source": "suricata",
                "event": {
                    "timestamp": "2026-06-17T08:00:00Z",
                    "src_ip": "10.0.2.88",
                    "src_port": 50422,
                    "dest_ip": "185.220.101.47",
                    "dest_port": 443,
                    "proto": "TCP",
                    "alert": {
                        "signature_id": 2024218,
                        "signature": "ET MALWARE Suspicious C2 Beacon",
                        "category": "A Network Trojan was Detected",
                        "severity": 1,
                    },
                },
            },
            {
                "name": "CloudTrail IAM escalation",
                "source": "cloudtrail",
                "event": {
                    "eventTime": "2026-06-17T08:04:00Z",
                    "eventSource": "iam.amazonaws.com",
                    "eventName": "AttachRolePolicy",
                    "awsRegion": "us-east-1",
                    "sourceIPAddress": "185.220.101.47",
                    "recipientAccountId": "123456789012",
                    "userIdentity": {
                        "userName": "compromised-build-user"
                    },
                },
            },
            {
                "name": "Zeek connection",
                "source": "zeek",
                "event": {
                    "ts": 1718611440.0,
                    "uid": "C8T7aa3E",
                    "id.orig_h": "10.0.3.12",
                    "id.orig_p": 53110,
                    "id.resp_h": "91.108.4.177",
                    "id.resp_p": 443,
                    "proto": "tcp",
                    "service": "ssl",
                    "orig_bytes": 982,
                    "resp_bytes": 1492,
                },
            },
        ]
    }
