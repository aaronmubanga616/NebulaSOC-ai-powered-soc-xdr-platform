from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=20000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20000)
    session_id: str = Field(default="default", min_length=1, max_length=128)
    include_context: bool = True


class AIChatResponse(BaseModel):
    answer: str
    provider: str
    model: str
    confidence: float
    sources: list[str]
    session_id: str
    context_items: int
