from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env", override=False)


def _as_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class AISettings:
    ollama_enabled: bool = _as_bool(os.getenv("OLLAMA_ENABLED"), True)
    ollama_url: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")

    cloud_enabled: bool = _as_bool(os.getenv("CLOUD_AI_ENABLED"), False)
    cloud_model: str = os.getenv("CLOUD_AI_MODEL", "openai/gpt-4o-mini")

    request_timeout_seconds: float = float(os.getenv("AI_REQUEST_TIMEOUT_SECONDS", "60"))
    retrieval_limit: int = int(os.getenv("AI_RETRIEVAL_LIMIT", "8"))
    max_context_characters: int = int(os.getenv("AI_MAX_CONTEXT_CHARACTERS", "18000"))
    max_history_messages: int = int(os.getenv("AI_MAX_HISTORY_MESSAGES", "12"))


settings = AISettings()
