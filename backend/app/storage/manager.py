from __future__ import annotations

import asyncio
import json
from typing import Any

from .config import settings
from .embeddings import deterministic_embedding
from .local_store import local_persistence
from .opensearch import opensearch_store
from .postgres import postgres_store
from .qdrant import qdrant_store
from .redis_cache import redis_cache


def _event_text(event: dict[str, Any]) -> str:
    event_meta = event.get("event", {})
    process = event.get("process", {})
    rule = event.get("rule", {})

    parts = [
        str(event.get("id", "")),
        str(event_meta.get("module", "")),
        str(event_meta.get("category", "")),
        str(event_meta.get("action", "")),
        str(event.get("host", {}).get("name", "")),
        str(event.get("source", {}).get("ip", "")),
        str(event.get("destination", {}).get("ip", "")),
        str(process.get("name", "")),
        str(process.get("command_line", "")),
        str(rule.get("name", "")),
        json.dumps(event, default=str),
    ]
    return " ".join(part for part in parts if part)


class StorageManager:
    async def persist_event(
        self,
        event: dict[str, Any],
        detections: list[dict[str, Any]],
    ) -> dict[str, Any]:
        local_persistence.save_event(event)

        text = _event_text(event)
        vector = deterministic_embedding(text)
        event_id = str(event.get("id", "unknown"))

        local_persistence.vector_upsert(event_id, vector)
        local_persistence.cache_set(f"event:{event_id}", event)

        operations = [
            postgres_store.save(event),
            opensearch_store.index_event(event),
            redis_cache.set_json(f"event:{event_id}", event),
            qdrant_store.upsert(
                event_id,
                vector,
                {
                    "event_id": event_id,
                    "source": event.get("event", {}).get("module", "unknown"),
                    "text": text[:4000],
                    "detections": detections,
                },
            ),
        ]

        results = await asyncio.gather(
            *operations,
            return_exceptions=True,
        )

        names = ["postgres", "opensearch", "redis", "qdrant"]
        backends: dict[str, Any] = {}

        for name, result in zip(names, results):
            if isinstance(result, Exception):
                backends[name] = {
                    "success": False,
                    "error": str(result),
                }
            else:
                backends[name] = {"success": True}

        return {
            "local": {"success": True},
            "backends": backends,
        }

    async def recent(self, limit: int = 50) -> list[dict[str, Any]]:
        if settings.postgres_enabled:
            try:
                events = await postgres_store.recent(limit)
                if events:
                    return events
            except Exception:
                pass

        return local_persistence.list_events(limit)

    async def search(
        self,
        query: str,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        if settings.opensearch_enabled:
            try:
                events = await opensearch_store.search(query, limit)
                if events:
                    return events
            except Exception:
                pass

        return local_persistence.search(query, limit)

    async def health(self) -> dict[str, Any]:
        postgres, redis, opensearch, qdrant = await asyncio.gather(
            postgres_store.health(),
            redis_cache.health(),
            opensearch_store.health(),
            qdrant_store.health(),
        )

        return {
            "mode": "hybrid",
            "local": {
                "enabled": True,
                "healthy": True,
                "vectors": local_persistence.vector_count(),
            },
            "postgres": postgres,
            "redis": redis,
            "opensearch": opensearch,
            "qdrant": qdrant,
        }


storage_manager = StorageManager()
