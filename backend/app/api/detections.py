from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.detection.engine import evaluate_event, list_rules

router = APIRouter()


class EventRequest(BaseModel):
    event: dict[str, Any] = Field(...)


@router.get("/rules")
async def get_rules():
    rules = list_rules()
    return {"items": rules, "total": len(rules)}


@router.get("/sample-events")
async def get_sample_events():
    return {
        "items": [
            {
                "name": "Encoded PowerShell",
                "event": {
                    "id": "evt-powershell",
                    "event": {"category": "process"},
                    "host": {"name": "WIN-WS-047"},
                    "process": {
                        "name": "powershell.exe",
                        "command_line": "powershell.exe -WindowStyle Hidden -EncodedCommand SQBFAFgA",
                    },
                },
            },
            {
                "name": "LSASS Access",
                "event": {
                    "id": "evt-lsass",
                    "event": {"category": "process"},
                    "host": {"name": "WIN-SRV-02"},
                    "process": {"name": "rundll32.exe"},
                    "target": {"process": {"name": "lsass.exe"}},
                },
            },
            {
                "name": "Benign Process",
                "event": {
                    "id": "evt-benign",
                    "event": {"category": "process"},
                    "host": {"name": "WIN-WS-010"},
                    "process": {
                        "name": "notepad.exe",
                        "command_line": "notepad.exe notes.txt",
                    },
                },
            },
        ]
    }


@router.post("/evaluate")
async def evaluate(payload: EventRequest):
    if not payload.event:
        raise HTTPException(status_code=400, detail="Event cannot be empty.")

    detections = evaluate_event(payload.event)
    return {
        "matched": bool(detections),
        "count": len(detections),
        "detections": detections,
    }
