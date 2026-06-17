from __future__ import annotations

from collections import deque
from threading import Lock
from typing import Any


class LocalPersistence:
    def __init__(self, max_events: int = 10000) -> None:
        self._events: deque[dict[str, Any]] = deque(maxlen=max_events)
        self._cache: dict[str, Any] = {}
        self._vectors: dict[str, list[float]] = {}
        self._lock = Lock()

    def save_event(self, event: dict[str, Any]) -> None:
        with self._lock:
            self._events.appendleft(event)

    def list_events(self, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._events)[:limit]

    def search(self, query: str, limit: int = 50) -> list[dict[str, Any]]:
        needle = query.lower().strip()
        with self._lock:
            events = list(self._events)

        if not needle:
            return events[:limit]

        matches = [
            event for event in events
            if needle in str(event).lower()
        ]
        return matches[:limit]

    def cache_set(self, key: str, value: Any) -> None:
        with self._lock:
            self._cache[key] = value

    def cache_get(self, key: str) -> Any:
        with self._lock:
            return self._cache.get(key)

    def vector_upsert(self, event_id: str, vector: list[float]) -> None:
        with self._lock:
            self._vectors[event_id] = vector

    def vector_count(self) -> int:
        with self._lock:
            return len(self._vectors)


local_persistence = LocalPersistence()
