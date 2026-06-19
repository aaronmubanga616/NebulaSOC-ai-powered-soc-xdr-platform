from __future__ import annotations

from collections import defaultdict, deque
from threading import Lock
from time import monotonic

from .config import settings


class InMemoryRateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> tuple[bool, int, int]:
        """
        Returns:
            allowed, remaining, reset_seconds
        """
        if not settings.rate_limit_enabled:
            return True, settings.rate_limit_requests, 0

        now = monotonic()
        window = settings.rate_limit_window_seconds
        max_hits = settings.rate_limit_requests

        with self._lock:
            bucket = self._hits[key]

            while bucket and now - bucket[0] > window:
                bucket.popleft()

            if len(bucket) >= max_hits:
                reset_seconds = max(1, int(window - (now - bucket[0])))
                return False, 0, reset_seconds

            bucket.append(now)
            remaining = max(0, max_hits - len(bucket))
            reset_seconds = window

        return True, remaining, reset_seconds


rate_limiter = InMemoryRateLimiter()
