from __future__ import annotations

from collections import defaultdict, deque
from threading import Lock
from typing import Any


class ConversationStore:
    def __init__(self, max_messages: int = 50) -> None:
        self._conversations: dict[str, deque[dict[str, Any]]] = defaultdict(
            lambda: deque(maxlen=max_messages)
        )
        self._lock = Lock()

    def append(self, session_id: str, role: str, content: str) -> None:
        with self._lock:
            self._conversations[session_id].append(
                {
                    "role": role,
                    "content": content,
                }
            )

    def history(
        self,
        session_id: str,
        limit: int = 12,
    ) -> list[dict[str, Any]]:
        with self._lock:
            messages = list(self._conversations.get(session_id, []))
        return messages[-limit:]

    def clear(self, session_id: str) -> None:
        with self._lock:
            self._conversations.pop(session_id, None)


conversation_store = ConversationStore()
