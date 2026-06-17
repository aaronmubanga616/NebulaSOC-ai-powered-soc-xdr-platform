from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from app.storage.manager import storage_manager

router = APIRouter()


class SearchRequest(BaseModel):
    query: str = Field(default="")
    limit: int = Field(default=50, ge=1, le=500)


@router.get("/health")
async def storage_health() -> dict[str, Any]:
    return await storage_manager.health()


@router.get("/events")
async def storage_events(
    limit: int = Query(default=50, ge=1, le=500),
) -> dict[str, Any]:
    items = await storage_manager.recent(limit)
    return {"items": items, "total": len(items)}


@router.post("/search")
async def storage_search(
    payload: SearchRequest,
) -> dict[str, Any]:
    items = await storage_manager.search(
        payload.query,
        payload.limit,
    )
    return {
        "query": payload.query,
        "items": items,
        "total": len(items),
    }
