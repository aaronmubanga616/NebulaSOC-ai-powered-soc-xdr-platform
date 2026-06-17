from __future__ import annotations

from typing import Any

from .config import settings


class OpenSearchStore:
    def __init__(self) -> None:
        self._client = None
        self._initialized = False

    def _get_client(self):
        if not settings.opensearch_enabled:
            return None

        if self._client is None:
            try:
                from opensearchpy import OpenSearch
            except ImportError as exc:
                raise RuntimeError(
                    "OpenSearch is enabled but opensearch-py is not installed."
                ) from exc

            use_ssl = settings.opensearch_url.startswith("https://")
            host = settings.opensearch_url.replace("https://", "").replace(
                "http://",
                "",
            )

            if ":" in host:
                hostname, port = host.rsplit(":", 1)
                port_value = int(port)
            else:
                hostname = host
                port_value = 443 if use_ssl else 9200

            self._client = OpenSearch(
                hosts=[{"host": hostname, "port": port_value}],
                use_ssl=use_ssl,
                verify_certs=False,
            )

        return self._client

    def _ensure_index(self) -> None:
        if not settings.opensearch_enabled or self._initialized:
            return

        client = self._get_client()
        if not client.indices.exists(settings.opensearch_index):
            client.indices.create(
                index=settings.opensearch_index,
                body={
                    "settings": {
                        "index.number_of_shards": 1,
                        "index.number_of_replicas": 0,
                    },
                    "mappings": {
                        "properties": {
                            "@timestamp": {"type": "date"},
                            "id": {"type": "keyword"},
                            "event.module": {"type": "keyword"},
                            "event.category": {"type": "keyword"},
                            "event.action": {"type": "keyword"},
                            "host.name": {"type": "keyword"},
                            "source.ip": {"type": "ip"},
                            "destination.ip": {"type": "ip"},
                            "message": {"type": "text"},
                        }
                    },
                },
            )

        self._initialized = True

    async def index_event(self, event: dict[str, Any]) -> None:
        if not settings.opensearch_enabled:
            return

        self._ensure_index()
        client = self._get_client()
        client.index(
            index=settings.opensearch_index,
            id=str(event.get("id")),
            body=event,
            refresh=False,
        )

    async def search(
        self,
        query: str,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        if not settings.opensearch_enabled:
            return []

        self._ensure_index()
        client = self._get_client()

        body = {
            "size": limit,
            "sort": [{"@timestamp": {"order": "desc"}}],
            "query": {
                "query_string": {
                    "query": query or "*",
                    "default_operator": "AND",
                }
            },
        }

        response = client.search(
            index=settings.opensearch_index,
            body=body,
        )
        return [
            hit["_source"]
            for hit in response.get("hits", {}).get("hits", [])
        ]

    async def health(self) -> dict[str, Any]:
        if not settings.opensearch_enabled:
            return {"enabled": False, "healthy": False}

        try:
            client = self._get_client()
            health = client.cluster.health()
            return {
                "enabled": True,
                "healthy": True,
                "status": health.get("status"),
            }
        except Exception as exc:
            return {
                "enabled": True,
                "healthy": False,
                "error": str(exc),
            }


opensearch_store = OpenSearchStore()
