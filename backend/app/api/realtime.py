from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel

from app.realtime.hub import realtime_hub
from app.realtime.service import realtime_service

router = APIRouter()


class AlertStatusUpdate(BaseModel):
    status: Literal["open", "triaged", "investigating", "contained", "resolved"]


@router.websocket("/stream")
async def realtime_stream(websocket: WebSocket) -> None:
    connection_id = await realtime_hub.connect(websocket)

    try:
        while True:
            # Keep the connection alive and allow the browser to send pings.
            message = await websocket.receive_text()

            if message.lower().strip() in {"ping", "heartbeat"}:
                await websocket.send_json(
                    {
                        "type": "connection.pong",
                        "message": "pong",
                    }
                )
    except WebSocketDisconnect:
        realtime_hub.disconnect(connection_id)
    except Exception:
        realtime_hub.disconnect(connection_id)


@router.get("/health")
async def realtime_health() -> dict[str, Any]:
    return {
        "status": "healthy",
        **realtime_service.stats(),
    }


@router.get("/events")
async def realtime_events(
    limit: int = Query(default=100, ge=1, le=500),
) -> dict[str, Any]:
    items = realtime_service.list_events(limit=limit)

    return {
        "items": items,
        "total": len(items),
    }


@router.get("/alerts")
async def realtime_alerts(
    limit: int = Query(default=100, ge=1, le=500),
) -> dict[str, Any]:
    items = realtime_service.list_alerts(limit=limit)

    return {
        "items": items,
        "total": len(items),
    }


@router.patch("/alerts/{alert_id}/status")
async def update_alert_status(
    alert_id: str,
    payload: AlertStatusUpdate,
) -> dict[str, Any]:
    alert = realtime_service.update_alert_status(
        alert_id,
        payload.status,
    )

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")

    return alert


@router.post("/demo")
async def demo_realtime_alert() -> dict[str, Any]:
    return await realtime_service.demo_alert()
