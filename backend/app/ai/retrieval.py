from __future__ import annotations

import json
from typing import Any

from app.detection.engine import list_rules
from app.storage.manager import storage_manager

from .config import settings


def _event_label(event: dict[str, Any]) -> str:
    meta = event.get("event", {})
    host = (
        event.get("host", {}).get("name")
        or event.get("source", {}).get("ip")
        or "unknown"
    )
    action = meta.get("action") or meta.get("dataset") or "event"
    module = meta.get("module", "unknown")
    event_id = event.get("id", "unknown")
    return f"{module}:{action}:{host}:{event_id}"


def _compact_json(value: Any, max_characters: int = 3000) -> str:
    serialized = json.dumps(
        value,
        ensure_ascii=False,
        default=str,
        separators=(",", ":"),
    )
    if len(serialized) <= max_characters:
        return serialized
    return serialized[:max_characters] + "...[truncated]"


async def retrieve_context(
    query: str,
) -> tuple[list[dict[str, Any]], list[str]]:
    context: list[dict[str, Any]] = []
    sources: list[str] = []

    events = await storage_manager.search(
        query=query,
        limit=settings.retrieval_limit,
    )

    for event in events:
        label = _event_label(event)
        context.append(
            {
                "type": "security_event",
                "label": label,
                "content": _compact_json(event),
            }
        )
        sources.append(label)

    query_lower = query.lower()
    matching_rules = []

    for rule in list_rules():
        searchable = " ".join(
            [
                str(rule.get("title", "")),
                str(rule.get("description", "")),
                str(rule.get("technique_id", "")),
                str(rule.get("tactic", "")),
                str(rule.get("log_source", "")),
            ]
        ).lower()

        if any(term in searchable for term in query_lower.split()):
            matching_rules.append(rule)

    for rule in matching_rules[:5]:
        label = (
            f"sigma:{rule.get('id', 'unknown')}:"
            f"{rule.get('technique_id', 'unknown')}"
        )
        context.append(
            {
                "type": "detection_rule",
                "label": label,
                "content": _compact_json(rule),
            }
        )
        sources.append(label)

    total = 0
    limited_context: list[dict[str, Any]] = []

    for item in context:
        size = len(item["content"])
        if total + size > settings.max_context_characters:
            break
        limited_context.append(item)
        total += size

    return limited_context, sources[: len(limited_context)]
