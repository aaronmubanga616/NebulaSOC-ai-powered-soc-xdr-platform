from __future__ import annotations

from typing import Any

from .config import settings


class QdrantStore:
    def __init__(self) -> None:
        self._client = None
        self._initialized = False
        self.vector_size = 64

    def _get_client(self):
        if not settings.qdrant_enabled:
            return None

        if self._client is None:
            try:
                from qdrant_client import QdrantClient
            except ImportError as exc:
                raise RuntimeError(
                    "Qdrant is enabled but qdrant-client is not installed."
                ) from exc

            self._client = QdrantClient(url=settings.qdrant_url)

        return self._client

    def _ensure_collection(self) -> None:
        if not settings.qdrant_enabled or self._initialized:
            return

        from qdrant_client.models import Distance, VectorParams

        client = self._get_client()
        collections = {
            item.name for item in client.get_collections().collections
        }

        if settings.qdrant_collection not in collections:
            client.create_collection(
                collection_name=settings.qdrant_collection,
                vectors_config=VectorParams(
                    size=self.vector_size,
                    distance=Distance.COSINE,
                ),
            )

        self._initialized = True

    async def upsert(
        self,
        event_id: str,
        vector: list[float],
        payload: dict[str, Any],
    ) -> None:
        if not settings.qdrant_enabled:
            return

        self._ensure_collection()

        from qdrant_client.models import PointStruct

        client = self._get_client()
        client.upsert(
            collection_name=settings.qdrant_collection,
            points=[
                PointStruct(
                    id=event_id.replace("evt-", "")[:32],
                    vector=vector,
                    payload=payload,
                )
            ],
        )

    async def health(self) -> dict[str, Any]:
        if not settings.qdrant_enabled:
            return {"enabled": False, "healthy": False}

        try:
            self._ensure_collection()
            client = self._get_client()
            info = client.get_collection(settings.qdrant_collection)
            return {
                "enabled": True,
                "healthy": True,
                "points_count": info.points_count,
            }
        except Exception as exc:
            return {
                "enabled": True,
                "healthy": False,
                "error": str(exc),
            }


qdrant_store = QdrantStore()
