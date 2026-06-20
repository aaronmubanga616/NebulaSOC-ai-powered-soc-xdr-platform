from __future__ import annotations

import asyncio
import os

from dotenv import load_dotenv

load_dotenv()

from app.ai.config import settings
from app.ai.providers import litellm_provider, ollama_provider


async def main() -> int:
    print("NebulaSOC AI provider test")
    print("=" * 60)
    print(f"Ollama enabled: {settings.ollama_enabled}")
    print(f"Ollama URL: {settings.ollama_url}")
    print(f"Ollama model: {settings.ollama_model}")
    print(f"Cloud enabled: {settings.cloud_enabled}")
    print(f"Cloud model: {settings.cloud_model}")
    print(f"GEMINI_API_KEY present: {bool(os.getenv('GEMINI_API_KEY'))}")
    print()

    installed = await ollama_provider.installed_models()

    print("Installed Ollama models:")
    if installed:
        for model in sorted(installed):
            print(f"  - {model}")
    else:
        print("  None found, or Ollama is unreachable.")

    print()
    print(
        "Configured Ollama model found:",
        settings.ollama_model in installed,
    )

    if settings.ollama_model in installed:
        try:
            result = await ollama_provider.chat(
                [{"role": "user", "content": "Reply with exactly: OLLAMA_OK"}]
            )
            print("Ollama chat test:", result.answer)
        except Exception as exc:
            print("Ollama chat test FAILED:", exc)

    print()
    print("Cloud key/config available:", await litellm_provider.available())

    if await litellm_provider.available():
        try:
            result = await litellm_provider.chat(
                [{"role": "user", "content": "Reply with exactly: GEMINI_OK"}]
            )
            print("Cloud chat test:", result.answer)
        except Exception as exc:
            print("Cloud chat test FAILED:", exc)

    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
