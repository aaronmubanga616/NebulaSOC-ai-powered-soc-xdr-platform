from __future__ import annotations

import asyncio
from typing import Any

from app.correlation.engine import correlation_engine
from app.detection.engine import evaluate_event
from app.realtime.service import realtime_service
from app.storage.manager import storage_manager

from .kafka import kafka_publisher
from .models import RawEventRequest
from .normalizer import normalize
from .store import event_store


async def _safe_publish_to_kafka(
    normalized: dict[str, Any],
) -> tuple[bool, str | None]:
    try:
        published = await asyncio.wait_for(
            kafka_publisher.publish(normalized),
            timeout=5,
        )
        return published, None
    except asyncio.TimeoutError:
        return False, "Kafka publish timed out after 5 seconds."
    except Exception as exc:
        return False, str(exc)


async def _safe_persist(
    normalized: dict[str, Any],
    detections: list[dict[str, Any]],
) -> dict[str, Any]:
    try:
        return await asyncio.wait_for(
            storage_manager.persist_event(
                normalized,
                detections,
            ),
            timeout=8,
        )
    except asyncio.TimeoutError:
        return {
            "local": {"success": True},
            "backends": {
                "storage": {
                    "success": False,
                    "error": "Storage persistence timed out after 8 seconds. Event was still processed locally.",
                }
            },
        }
    except Exception as exc:
        return {
            "local": {"success": True},
            "backends": {
                "storage": {
                    "success": False,
                    "error": str(exc),
                }
            },
        }


async def _safe_realtime_publish(
    normalized: dict[str, Any],
    detections: list[dict[str, Any]],
    incidents: list[dict[str, Any]],
    persistence: dict[str, Any],
) -> str | None:
    try:
        await asyncio.wait_for(
            realtime_service.publish_ingestion_result(
                normalized=normalized,
                detections=detections,
                incidents=incidents,
                persistence=persistence,
            ),
            timeout=3,
        )
        return None
    except asyncio.TimeoutError:
        return "Realtime broadcast timed out after 3 seconds."
    except Exception as exc:
        return str(exc)


async def ingest(payload: RawEventRequest) -> dict[str, Any]:
    normalized = normalize(payload.source, payload.event)
    detections = evaluate_event(normalized)

    incidents = correlation_engine.correlate_event(
        normalized,
        detections,
    )

    # Always update the in-memory operational view before external storage.
    event_store.add(normalized, detections)

    kafka_task = _safe_publish_to_kafka(normalized)
    persistence_task = _safe_persist(normalized, detections)

    (published_to_kafka, kafka_error), persistence = await asyncio.gather(
        kafka_task,
        persistence_task,
    )

    realtime_error = await _safe_realtime_publish(
        normalized=normalized,
        detections=detections,
        incidents=incidents,
        persistence=persistence,
    )

    return {
        "normalized": normalized,
        "detections": detections,
        "incidents": incidents,
        "published_to_kafka": published_to_kafka,
        "kafka_error": kafka_error,
        "persistence": persistence,
        "realtime_error": realtime_error,
    }
