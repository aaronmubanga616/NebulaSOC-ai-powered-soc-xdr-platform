from __future__ import annotations

import json
from typing import Any

from .config import settings


class PostgresStore:
    def __init__(self) -> None:
        self._engine = None
        self._session_factory = None
        self._initialized = False

    async def initialize(self) -> None:
        if not settings.postgres_enabled or self._initialized:
            return

        try:
            from sqlalchemy import JSON, DateTime, Integer, String, Text
            from sqlalchemy.ext.asyncio import (
                AsyncSession,
                async_sessionmaker,
                create_async_engine,
            )
            from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
            from sqlalchemy.sql import func
        except ImportError as exc:
            raise RuntimeError(
                "PostgreSQL is enabled but SQLAlchemy/asyncpg are not installed."
            ) from exc

        class Base(DeclarativeBase):
            pass

        class SecurityEvent(Base):
            __tablename__ = "security_events"

            pk: Mapped[int] = mapped_column(Integer, primary_key=True)
            event_id: Mapped[str] = mapped_column(
                String(128),
                unique=True,
                index=True,
            )
            timestamp: Mapped[Any] = mapped_column(
                DateTime(timezone=True),
                server_default=func.now(),
                index=True,
            )
            source: Mapped[str] = mapped_column(String(64), index=True)
            host: Mapped[str] = mapped_column(String(255), index=True)
            category: Mapped[str] = mapped_column(String(128), index=True)
            action: Mapped[str] = mapped_column(String(255), index=True)
            severity: Mapped[str] = mapped_column(String(32), index=True)
            raw_json: Mapped[dict[str, Any]] = mapped_column(JSON)
            searchable_text: Mapped[str] = mapped_column(Text)

        self.SecurityEvent = SecurityEvent
        self._engine = create_async_engine(
            settings.postgres_dsn,
            pool_pre_ping=True,
        )
        self._session_factory = async_sessionmaker(
            self._engine,
            class_=AsyncSession,
            expire_on_commit=False,
        )

        async with self._engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

        self._initialized = True

    async def save(self, event: dict[str, Any]) -> None:
        if not settings.postgres_enabled:
            return

        await self.initialize()

        from sqlalchemy import select

        event_meta = event.get("event", {})
        source = str(event_meta.get("module", "unknown"))
        host = str(
            event.get("host", {}).get("name")
            or event.get("source", {}).get("ip")
            or "unknown"
        )
        category = str(event_meta.get("category", "unknown"))
        action = str(event_meta.get("action", "unknown"))
        severity = str(event_meta.get("severity", "unknown"))
        event_id = str(event.get("id", "unknown"))

        async with self._session_factory() as session:
            existing = await session.execute(
                select(self.SecurityEvent).where(
                    self.SecurityEvent.event_id == event_id
                )
            )
            if existing.scalar_one_or_none() is not None:
                return

            record = self.SecurityEvent(
                event_id=event_id,
                source=source,
                host=host,
                category=category,
                action=action,
                severity=severity,
                raw_json=event,
                searchable_text=json.dumps(event, default=str),
            )
            session.add(record)
            await session.commit()

    async def recent(self, limit: int = 50) -> list[dict[str, Any]]:
        if not settings.postgres_enabled:
            return []

        await self.initialize()

        from sqlalchemy import select

        async with self._session_factory() as session:
            result = await session.execute(
                select(self.SecurityEvent)
                .order_by(self.SecurityEvent.pk.desc())
                .limit(limit)
            )
            return [row.raw_json for row in result.scalars().all()]

    async def health(self) -> dict[str, Any]:
        if not settings.postgres_enabled:
            return {"enabled": False, "healthy": False}

        try:
            await self.initialize()
            from sqlalchemy import text

            async with self._engine.connect() as connection:
                await connection.execute(text("SELECT 1"))

            return {"enabled": True, "healthy": True}
        except Exception as exc:
            return {
                "enabled": True,
                "healthy": False,
                "error": str(exc),
            }


postgres_store = PostgresStore()
