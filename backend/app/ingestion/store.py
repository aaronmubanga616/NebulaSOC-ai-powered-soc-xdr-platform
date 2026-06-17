from __future__ import annotations

from collections import Counter, deque
from threading import Lock
from typing import Any


class InMemoryEventStore:
    def __init__(self, max_events: int = 5000) -> None:
        self._events: deque[dict[str, Any]] = deque(maxlen=max_events)
        self._source_counts: Counter[str] = Counter()
        self._detection_count = 0
        self._lock = Lock()

    def add(
        self,
        event: dict[str, Any],
        detections: list[dict[str, Any]],
    ) -> None:
        record = {
            "event": event,
            "detections": detections,
        }

        with self._lock:
            self._events.appendleft(record)
            module = str(event.get("event", {}).get("module", "unknown"))
            self._source_counts[module] += 1
            self._detection_count += len(detections)

    def list(
        self,
        limit: int = 50,
        source: str | None = None,
    ) -> list[dict[str, Any]]:
        with self._lock:
            events = list(self._events)

        if source:
            events = [
                item
                for item in events
                if item.get("event", {})
                .get("event", {})
                .get("module") == source
            ]

        return events[:limit]

    def stats(self) -> dict[str, Any]:
        with self._lock:
            return {
                "events_ingested": sum(self._source_counts.values()),
                "detections_generated": self._detection_count,
                "sources": dict(self._source_counts),
                "buffer_size": len(self._events),
            }


event_store = InMemoryEventStore()
