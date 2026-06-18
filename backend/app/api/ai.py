from __future__ import annotations

from typing import Any

from fastapi import APIRouter

from app.ai.conversations import conversation_store
from app.ai.models import AIChatRequest, AIChatResponse
from app.ai.orchestrator import provider_health, run_soc_chat

router = APIRouter()


@router.get("/health")
async def ai_health() -> dict[str, Any]:
    return await provider_health()


@router.post("/chat", response_model=AIChatResponse)
async def ai_chat(payload: AIChatRequest) -> AIChatResponse:
    result = await run_soc_chat(
        message=payload.message,
        session_id=payload.session_id,
        include_context=payload.include_context,
    )
    return AIChatResponse(**result)


@router.get("/conversations/{session_id}")
async def conversation_history(
    session_id: str,
) -> dict[str, Any]:
    items = conversation_store.history(session_id, limit=50)
    return {
        "session_id": session_id,
        "items": items,
        "total": len(items),
    }


@router.delete("/conversations/{session_id}")
async def clear_conversation(
    session_id: str,
) -> dict[str, Any]:
    conversation_store.clear(session_id)
    return {
        "session_id": session_id,
        "cleared": True,
    }
