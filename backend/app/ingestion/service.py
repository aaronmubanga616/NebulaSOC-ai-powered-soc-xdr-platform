from __future__ import annotations

from typing import Any

from app.detection.engine import evaluate_event
from app.storage.manager import storage_manager

from .kafka import kafka_publisher
from .models import RawEventRequest
from .normalizer import normalize
from .store import event_store


async def ingest(payload: RawEventRequest) -> dict[str, Any]:
    normalized = normalize(payload.source, payload.event)
    detections = evaluate_event(normalized)

    published_to_kafka = False
    kafka_error: str | None = None

    try:
        published_to_kafka = await kafka_publisher.publish(normalized)
    except Exception as exc:
        kafka_error = str(exc)

    event_store.add(normalized, detections)
    persistence = await storage_manager.persist_event(
        normalized,
        detections,
    )

    return {
        "normalized": normalized,
        "detections": detections,
        "published_to_kafka": published_to_kafka,
        "kafka_error": kafka_error,
        "persistence": persistence,
    }
