from __future__ import annotations

import json
import os
from typing import Any


class KafkaPublisher:
    def __init__(self) -> None:
        self.enabled = os.getenv("KAFKA_ENABLED", "false").lower() == "true"
        self.bootstrap_servers = os.getenv(
            "KAFKA_BOOTSTRAP_SERVERS",
            "127.0.0.1:9092",
        )
        self.topic = os.getenv("KAFKA_TOPIC", "nebula.normalized.events")
        self._producer = None

    async def start(self) -> None:
        if not self.enabled or self._producer is not None:
            return

        try:
            from aiokafka import AIOKafkaProducer
        except ImportError as exc:
            raise RuntimeError(
                "KAFKA_ENABLED=true but aiokafka is not installed."
            ) from exc

        self._producer = AIOKafkaProducer(
            bootstrap_servers=self.bootstrap_servers,
            value_serializer=lambda value: json.dumps(value).encode("utf-8"),
        )
        await self._producer.start()

    async def publish(self, event: dict[str, Any]) -> bool:
        if not self.enabled:
            return False

        await self.start()
        await self._producer.send_and_wait(self.topic, event)
        return True

    async def stop(self) -> None:
        if self._producer is not None:
            await self._producer.stop()
            self._producer = None


kafka_publisher = KafkaPublisher()
