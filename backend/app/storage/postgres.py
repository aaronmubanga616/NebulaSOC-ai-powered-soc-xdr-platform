from __future__ import annotations

import json
from typing import Any

from .config import settings

try:
    from sqlalchemy import (
        JSON,
        Column,
        DateTime,
        Integer,
        MetaData,
        String,
        Table,
        Text,
        func,
        insert,
        select,
        text,
    )
    from sqlalchemy.ext.asyncio import (
        AsyncEngine,
        AsyncSession,
        async_sessionmaker,
        create_async_engine,
    )
except ImportError:
    JSON = None
    Column = None
    DateTime = None
    Integer = None
    MetaData = None
    String = None
    Table = None
    Text = None
    func = None
    insert = None
    select = None
    text = None
    AsyncEngine = Any
    AsyncSession = Any
    async_sessionmaker = None
    create_async_engine = None


metadata = MetaData() if MetaData is not None else None

security_events = (
    Table(
        "security_events",
        metadata,
        Column("pk", Integer, primary_key=True, autoincrement=True),
        Column("event_id", String(128), unique=True, nullable=False, index=True),
        Column(
            "timestamp",
            DateTime(timezone=True),
            nullable=False,
            server_default=func.now(),
            index=True,
        ),
        Column("source", String(64), nullable=False, index=True),
        Column("host", String(255), nullable=False, index=True),
        Column("category", String(128), nullable=False, index=True),
        Column("action", String(255), nullable=False, index=True),
        Column("severity", String(32), nullable=False, index=True),
        Column("raw_json", JSON, nullable=False),
        Column("searchable_text", Text, nullable=False),
    )
    if Table is not None
    else None
)


class PostgresStore:
    def __init__(self) -> None:
        self._engine: AsyncEngine | None = None
        self._session_factory: async_sessionmaker[AsyncSession] | None = None
        self._initialized = False

    def _check_dependencies(self) -> None:
        if (
            create_async_engine is None
            or async_sessionmaker is None
            or metadata is None
            or security_events is None
        ):
            raise RuntimeError(
                "PostgreSQL is enabled, but SQLAlchemy/asyncpg are not installed. "
                "Run: .\\.venv\\Scripts\\python.exe -m pip install "
                "SQLAlchemy asyncpg"
            )

    async def initialize(self) -> None:
        if not settings.postgres_enabled or self._initialized:
            return

        self._check_dependencies()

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
            await connection.run_sync(metadata.create_all)

        self._initialized = True

    async def save(self, event: dict[str, Any]) -> None:
        if not settings.postgres_enabled:
            return

        await self.initialize()

        if self._session_factory is None:
            raise RuntimeError("PostgreSQL session factory is unavailable.")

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
            existing_query = select(security_events.c.pk).where(
                security_events.c.event_id == event_id
            )
            existing = await session.execute(existing_query)

            if existing.scalar_one_or_none() is not None:
                return

            statement = insert(security_events).values(
                event_id=event_id,
                source=source,
                host=host,
                category=category,
                action=action,
                severity=severity,
                raw_json=event,
                searchable_text=json.dumps(event, default=str),
            )

            await session.execute(statement)
            await session.commit()

    async def recent(self, limit: int = 50) -> list[dict[str, Any]]:
        if not settings.postgres_enabled:
            return []

        await self.initialize()

        if self._session_factory is None:
            raise RuntimeError("PostgreSQL session factory is unavailable.")

        statement = (
            select(security_events.c.raw_json)
            .order_by(security_events.c.pk.desc())
            .limit(limit)
        )

        async with self._session_factory() as session:
            result = await session.execute(statement)
            return list(result.scalars().all())

    async def health(self) -> dict[str, Any]:
        if not settings.postgres_enabled:
            return {"enabled": False, "healthy": False}

        try:
            await self.initialize()

            if self._engine is None:
                raise RuntimeError("PostgreSQL engine is unavailable.")

            async with self._engine.connect() as connection:
                await connection.execute(text("SELECT 1"))

            return {
                "enabled": True,
                "healthy": True,
            }
        except Exception as exc:
            return {
                "enabled": True,
                "healthy": False,
                "error": str(exc),
            }

    async def close(self) -> None:
        if self._engine is not None:
            await self._engine.dispose()
            self._engine = None
            self._session_factory = None
            self._initialized = False


postgres_store = PostgresStore()
