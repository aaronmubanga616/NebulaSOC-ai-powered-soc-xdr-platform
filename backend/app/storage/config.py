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
class StorageSettings:
    postgres_enabled: bool = _as_bool(os.getenv("POSTGRES_ENABLED"), False)
    postgres_dsn: str = os.getenv(
        "POSTGRES_DSN",
        "postgresql+asyncpg://nebula:nebula@127.0.0.1:5432/nebulasoc",
    )

    redis_enabled: bool = _as_bool(os.getenv("REDIS_ENABLED"), False)
    redis_url: str = os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0")

    opensearch_enabled: bool = _as_bool(os.getenv("OPENSEARCH_ENABLED"), False)
    opensearch_url: str = os.getenv("OPENSEARCH_URL", "http://127.0.0.1:9200")
    opensearch_index: str = os.getenv("OPENSEARCH_INDEX", "nebula-events")

    qdrant_enabled: bool = _as_bool(os.getenv("QDRANT_ENABLED"), False)
    qdrant_url: str = os.getenv("QDRANT_URL", "http://127.0.0.1:6333")
    qdrant_collection: str = os.getenv("QDRANT_COLLECTION", "nebula-event-embeddings")

    cache_ttl_seconds: int = int(os.getenv("CACHE_TTL_SECONDS", "300"))


settings = StorageSettings()
