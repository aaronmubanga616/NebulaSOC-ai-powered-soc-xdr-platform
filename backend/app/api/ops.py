from __future__ import annotations

import asyncio
import os
import platform
import socket
import time
from datetime import datetime, timezone
from typing import Any
from urllib.request import Request, urlopen

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

STARTED_AT = time.time()


class SmokeTarget(BaseModel):
    name: str
    url: str


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def redact_value(key: str, value: str | None) -> str | None:
    if not value:
        return value

    lowered = key.lower()
    secret_markers = ["key", "token", "secret", "password", "credential"]

    if any(marker in lowered for marker in secret_markers):
        return "***redacted***"

    if len(value) > 110:
        return value[:42] + "...redacted..."

    return value


def env_value(*names: str, default: str | None = None) -> str | None:
    for name in names:
        value = os.getenv(name)
        if value:
            return value

    return default


def service_url(service: str) -> str | None:
    service = service.lower()

    defaults = {
        "backend": "http://127.0.0.1:8000/health",
        "opensearch": "http://opensearch:9200",
        "qdrant": "http://qdrant:6333/healthz",
        "ollama": "http://host.docker.internal:11434/api/tags",
    }

    env_map = {
        "opensearch": ("OPENSEARCH_URL", "OPENSEARCH_HOST"),
        "qdrant": ("QDRANT_URL", "QDRANT_HOST"),
        "ollama": ("OLLAMA_BASE_URL", "OLLAMA_URL"),
    }

    if service in env_map:
        configured = env_value(*env_map[service])
        if configured:
            configured = configured.rstrip("/")

            if service == "qdrant":
                return configured + "/healthz"

            if service == "ollama" and not configured.endswith("/api/tags"):
                return configured + "/api/tags"

            return configured

    return defaults.get(service)


def http_check(name: str, url: str, timeout: float = 2.0) -> dict[str, Any]:
    started = time.perf_counter()

    try:
        request = Request(url, method="GET")
        with urlopen(request, timeout=timeout) as response:
            body = response.read(260).decode("utf-8", errors="ignore")
            elapsed_ms = round((time.perf_counter() - started) * 1000)

            return {
                "name": name,
                "status": "healthy" if 200 <= response.status < 500 else "degraded",
                "url": url,
                "status_code": response.status,
                "latency_ms": elapsed_ms,
                "message": body[:180],
            }
    except Exception as exc:  # noqa: BLE001
        elapsed_ms = round((time.perf_counter() - started) * 1000)

        return {
            "name": name,
            "status": "unavailable",
            "url": url,
            "latency_ms": elapsed_ms,
            "message": str(exc),
        }


async def async_http_check(name: str, url: str) -> dict[str, Any]:
    return await asyncio.to_thread(http_check, name, url)


@router.get("/status")
async def ops_status() -> dict[str, Any]:
    uptime_seconds = int(time.time() - STARTED_AT)

    return {
        "status": "online",
        "service": "NebulaSOC Operations API",
        "time": now_utc(),
        "uptime_seconds": uptime_seconds,
        "host": {
            "hostname": socket.gethostname(),
            "python": platform.python_version(),
            "system": platform.system(),
            "release": platform.release(),
        },
        "runtime": {
            "environment": os.getenv("ENVIRONMENT", "production-like"),
            "api_prefix": "/api/v1",
            "gateway": os.getenv("PUBLIC_BASE_URL", "http://localhost:8081"),
        },
        "features": {
            "postgres": bool(env_value("DATABASE_URL", "POSTGRES_URL")),
            "redis": bool(env_value("REDIS_URL")),
            "opensearch": bool(env_value("OPENSEARCH_URL", "OPENSEARCH_HOST")),
            "qdrant": bool(env_value("QDRANT_URL", "QDRANT_HOST")),
            "redpanda": bool(env_value("KAFKA_BOOTSTRAP_SERVERS", "REDPANDA_BROKERS")),
            "ollama": bool(env_value("OLLAMA_BASE_URL", "OLLAMA_URL")),
            "cloud_ai": bool(env_value("GEMINI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY")),
        },
    }


@router.get("/health/deep")
async def deep_health() -> dict[str, Any]:
    targets: list[tuple[str, str]] = [
        ("backend", "http://127.0.0.1:8000/health"),
    ]

    for name in ["opensearch", "qdrant", "ollama"]:
        url = service_url(name)
        if url:
            targets.append((name, url))

    checks = await asyncio.gather(
        *[async_http_check(name, url) for name, url in targets]
    )

    unavailable = [
        item for item in checks
        if item["status"] == "unavailable"
    ]

    return {
        "status": "healthy" if not unavailable else "degraded",
        "checked_at": now_utc(),
        "checks": checks,
        "summary": {
            "total": len(checks),
            "healthy": len([item for item in checks if item["status"] == "healthy"]),
            "degraded": len([item for item in checks if item["status"] == "degraded"]),
            "unavailable": len(unavailable),
        },
    }


@router.get("/config")
async def safe_config() -> dict[str, Any]:
    keys = [
        "ENVIRONMENT",
        "PUBLIC_BASE_URL",
        "CORS_ORIGINS",
        "DATABASE_URL",
        "REDIS_URL",
        "OPENSEARCH_URL",
        "QDRANT_URL",
        "KAFKA_BOOTSTRAP_SERVERS",
        "OLLAMA_BASE_URL",
        "OLLAMA_MODEL",
        "AI_PROVIDER",
        "CLOUD_MODEL",
        "GEMINI_API_KEY",
        "OPENAI_API_KEY",
        "ANTHROPIC_API_KEY",
    ]

    return {
        "generated_at": now_utc(),
        "config": {
            key: redact_value(key, os.getenv(key))
            for key in keys
            if os.getenv(key) is not None
        },
    }


@router.get("/release")
async def release_info() -> dict[str, Any]:
    return {
        "name": "NebulaSOC",
        "stage": 12,
        "stage_name": "Production Operations and Portfolio Readiness",
        "version": os.getenv("APP_VERSION", "0.12.0"),
        "build": os.getenv("BUILD_SHA", "local-docker"),
        "capabilities": [
            "AI SOC/XDR dashboard",
            "telemetry ingestion",
            "sigma-style detection engineering",
            "incident correlation",
            "MITRE ATT&CK mapping",
            "AI analyst with local/cloud provider support",
            "security hardening",
            "real-time operations stream",
            "production Docker stack",
            "operations monitoring",
        ],
    }


@router.get("/runbook")
async def runbook() -> dict[str, Any]:
    return {
        "title": "Production Runbook",
        "sections": [
            {
                "name": "Start stack",
                "commands": [
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production up -d",
                ],
            },
            {
                "name": "Stop stack",
                "commands": [
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production down",
                ],
            },
            {
                "name": "Check containers",
                "commands": [
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production ps",
                    ".\\CHECK_PROD.ps1",
                    ".\\SMOKE_TEST_PROD.ps1",
                ],
            },
            {
                "name": "Read logs",
                "commands": [
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f backend",
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f frontend",
                    "docker compose -f infra/docker/docker-compose.prod.yml --env-file .env.production logs -f nginx",
                ],
            },
        ],
    }


@router.post("/smoke-test")
async def smoke_test(targets: list[SmokeTarget]) -> dict[str, Any]:
    checks = await asyncio.gather(
        *[async_http_check(target.name, target.url) for target in targets]
    )

    failed = [item for item in checks if item["status"] == "unavailable"]

    return {
        "status": "passed" if not failed else "failed",
        "checked_at": now_utc(),
        "checks": checks,
    }
