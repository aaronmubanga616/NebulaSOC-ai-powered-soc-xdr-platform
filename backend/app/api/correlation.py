from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.correlation.engine import correlation_engine
from app.detection.engine import evaluate_event
from app.ingestion.store import event_store
from app.storage.manager import storage_manager

router = APIRouter()


class IncidentStatusUpdate(BaseModel):
    status: Literal["open", "investigating", "contained", "resolved", "closed"]


async def rebuild_correlations_from_events(limit: int = 500) -> dict[str, Any]:
    correlation_engine.clear()

    processed_event_ids: set[str] = set()
    events_seen = 0
    detections_seen = 0
    incident_updates = 0

    # Rebuild from in-memory ingestion records first.
    for record in reversed(event_store.list(limit=limit)):
        event = record.get("event", {})
        if not isinstance(event, dict):
            continue

        event_id = str(event.get("id", ""))
        if event_id:
            processed_event_ids.add(event_id)

        detections = record.get("detections") or evaluate_event(event)
        if not isinstance(detections, list):
            detections = []

        events_seen += 1
        detections_seen += len(detections)
        incident_updates += len(correlation_engine.correlate_event(event, detections))

    # Rebuild from persisted storage events. This helps after backend restarts.
    try:
        persisted_events = await storage_manager.recent(limit=limit)
    except Exception:
        persisted_events = []

    for event in reversed(persisted_events):
        if not isinstance(event, dict):
            continue

        event_id = str(event.get("id", ""))
        if event_id and event_id in processed_event_ids:
            continue

        if event_id:
            processed_event_ids.add(event_id)

        detections = evaluate_event(event)

        events_seen += 1
        detections_seen += len(detections)
        incident_updates += len(correlation_engine.correlate_event(event, detections))

    incidents = correlation_engine.list_incidents(limit=limit)

    return {
        "rebuilt": True,
        "events_seen": events_seen,
        "detections_seen": detections_seen,
        "incident_updates": incident_updates,
        "incidents": len(incidents),
    }


@router.get("/health")
async def correlation_health() -> dict[str, Any]:
    incidents = correlation_engine.list_incidents(limit=1000)
    return {
        "status": "healthy",
        "incidents": len(incidents),
        "open": len([item for item in incidents if item["status"] == "open"]),
        "investigating": len([item for item in incidents if item["status"] == "investigating"]),
    }


@router.post("/rebuild")
async def rebuild_correlations(limit: int = Query(default=500, ge=1, le=5000)) -> dict[str, Any]:
    return await rebuild_correlations_from_events(limit=limit)


@router.get("/incidents")
async def list_correlated_incidents(
    status: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    auto_rebuild: bool = Query(default=True),
) -> dict[str, Any]:
    items = correlation_engine.list_incidents(status=status, limit=limit)

    if auto_rebuild and not items:
        await rebuild_correlations_from_events(limit=500)
        items = correlation_engine.list_incidents(status=status, limit=limit)

    return {"items": items, "total": len(items)}


@router.get("/incidents/{incident_id}")
async def get_correlated_incident(incident_id: str) -> dict[str, Any]:
    incident = correlation_engine.get_incident(incident_id)

    if not incident:
        await rebuild_correlations_from_events(limit=500)
        incident = correlation_engine.get_incident(incident_id)

    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    return incident


@router.patch("/incidents/{incident_id}/status")
async def update_incident_status(
    incident_id: str,
    payload: IncidentStatusUpdate,
) -> dict[str, Any]:
    incident = correlation_engine.update_status(incident_id, payload.status)

    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    return incident


@router.get("/attack-graph")
async def attack_graph(auto_rebuild: bool = Query(default=True)) -> dict[str, Any]:
    graph = correlation_engine.attack_graph()

    if auto_rebuild and not graph.get("nodes"):
        await rebuild_correlations_from_events(limit=500)
        graph = correlation_engine.attack_graph()

    return graph


@router.post("/clear")
async def clear_correlations() -> dict[str, Any]:
    correlation_engine.clear()
    return {"cleared": True}
