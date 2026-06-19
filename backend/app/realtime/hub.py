from __future__ import annotations

import json
from threading import Lock
from typing import Any
from uuid import uuid4

from fastapi import WebSocket


class RealtimeHub:
    def __init__(self) -> None:
        self._connections: dict[str, WebSocket] = {}
        self._lock = Lock()

    @property
    def connection_count(self) -> int:
        with self._lock:
            return len(self._connections)

    async def connect(self, websocket: WebSocket) -> str:
        await websocket.accept()
        connection_id = f"ws-{uuid4().hex[:10]}"

        with self._lock:
            self._connections[connection_id] = websocket

        await websocket.send_json(
            {
                "type": "connection.ready",
                "connection_id": connection_id,
                "message": "NebulaSOC realtime stream connected.",
            }
        )

        return connection_id

    def disconnect(self, connection_id: str) -> None:
        with self._lock:
            self._connections.pop(connection_id, None)

    async def broadcast(self, message: dict[str, Any]) -> None:
        with self._lock:
            connections = list(self._connections.items())

        dead_connections: list[str] = []

        for connection_id, websocket in connections:
            try:
                await websocket.send_text(json.dumps(message, default=str))
            except Exception:
                dead_connections.append(connection_id)

        if dead_connections:
            with self._lock:
                for connection_id in dead_connections:
                    self._connections.pop(connection_id, None)


realtime_hub = RealtimeHub()
