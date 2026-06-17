from __future__ import annotations

import json
from typing import Any

from .config import settings


class RedisCache:
    def __init__(self) -> None:
        self._client = None

    async def _get_client(self):
        if not settings.redis_enabled:
            return None

        if self._client is None:
            try:
                import redis.asyncio as redis
            except ImportError as exc:
                raise RuntimeError(
                    "Redis is enabled but the redis package is not installed."
                ) from exc

            self._client = redis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
            )

        return self._client

    async def set_json(
        self,
        key: str,
        value: Any,
        ttl: int | None = None,
    ) -> None:
        client = await self._get_client()
        if client is None:
            return

        await client.set(
            key,
            json.dumps(value, default=str),
            ex=ttl or settings.cache_ttl_seconds,
        )

    async def get_json(self, key: str) -> Any:
        client = await self._get_client()
        if client is None:
            return None

        value = await client.get(key)
        return json.loads(value) if value else None

    async def health(self) -> dict[str, Any]:
        if not settings.redis_enabled:
            return {"enabled": False, "healthy": False}

        try:
            client = await self._get_client()
            await client.ping()
            return {"enabled": True, "healthy": True}
        except Exception as exc:
            return {
                "enabled": True,
                "healthy": False,
                "error": str(exc),
            }


redis_cache = RedisCache()
