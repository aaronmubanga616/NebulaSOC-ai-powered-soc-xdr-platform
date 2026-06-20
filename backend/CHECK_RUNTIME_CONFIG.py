from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

backend_dir = Path(__file__).resolve().parent
load_dotenv(backend_dir / ".env", override=False)

from app.ai.config import settings as ai_settings
from app.ai.providers import litellm_provider
from app.storage.config import settings as storage_settings


def masked(value: str | None) -> str:
    if not value:
        return "MISSING"
    return value[:4] + "..." + value[-4:] if len(value) > 8 else "PRESENT"


print("Backend runtime config")
print("=" * 60)
print(f".env path: {backend_dir / '.env'}")
print(f".env exists: {(backend_dir / '.env').exists()}")
print()
print("AI")
print(f"OLLAMA_ENABLED: {ai_settings.ollama_enabled}")
print(f"OLLAMA_URL: {ai_settings.ollama_url}")
print(f"OLLAMA_MODEL: {ai_settings.ollama_model}")
print(f"CLOUD_AI_ENABLED: {ai_settings.cloud_enabled}")
print(f"CLOUD_AI_MODEL raw: {ai_settings.cloud_model}")
print(f"CLOUD_AI_MODEL normalized: {litellm_provider.model}")
print(f"GEMINI_API_KEY: {masked(os.getenv('GEMINI_API_KEY'))}")
print()
print("Storage")
print(f"POSTGRES_ENABLED: {storage_settings.postgres_enabled}")
print(f"REDIS_ENABLED: {storage_settings.redis_enabled}")
print(f"OPENSEARCH_ENABLED: {storage_settings.opensearch_enabled}")
print(f"QDRANT_ENABLED: {storage_settings.qdrant_enabled}")
print(f"POSTGRES_DSN: {storage_settings.postgres_dsn}")
print(f"REDIS_URL: {storage_settings.redis_url}")
print(f"OPENSEARCH_URL: {storage_settings.opensearch_url}")
print(f"QDRANT_URL: {storage_settings.qdrant_url}")
