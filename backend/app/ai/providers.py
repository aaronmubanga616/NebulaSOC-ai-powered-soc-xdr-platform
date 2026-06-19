from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any
import httpx

from .config import settings


@dataclass(frozen=True)
class ProviderResult:
    answer: str
    provider: str
    model: str


def normalize_cloud_model(model: str) -> str:
    value = model.strip()
    if value.startswith("models/"):
        value = value.removeprefix("models/")
    if value.startswith("gemini-"):
        return f"gemini/{value}"
    return value


class OllamaProvider:
    name = "ollama"

    async def installed_models(self) -> set[str]:
        if not settings.ollama_enabled:
            return set()
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{settings.ollama_url.rstrip('/')}/api/tags")
                response.raise_for_status()
                payload = response.json()
        except Exception:
            return set()

        names: set[str] = set()
        for item in payload.get("models", []):
            if isinstance(item, dict):
                if isinstance(item.get("name"), str):
                    names.add(item["name"])
                if isinstance(item.get("model"), str):
                    names.add(item["model"])
        return names

    async def available(self) -> bool:
        return settings.ollama_enabled and settings.ollama_model in await self.installed_models()

    async def chat(self, messages: list[dict[str, str]]) -> ProviderResult:
        url = f"{settings.ollama_url.rstrip('/')}/api/chat"
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.post(
                url,
                json={
                    "model": settings.ollama_model,
                    "messages": messages,
                    "stream": False,
                    "options": {"temperature": 0.2},
                },
            )
            if not response.is_success:
                raise RuntimeError(
                    f"Ollama request failed ({response.status_code}) for "
                    f"model {settings.ollama_model!r}: {response.text[:1000]}"
                )
            payload = response.json()

        content = payload.get("message", {}).get("content")
        if not isinstance(content, str) or not content.strip():
            raise RuntimeError(f"Ollama model {settings.ollama_model!r} returned an empty response.")

        return ProviderResult(answer=content.strip(), provider=self.name, model=settings.ollama_model)


class LiteLLMProvider:
    name = "litellm"

    @property
    def model(self) -> str:
        return normalize_cloud_model(settings.cloud_model)

    def _api_key(self) -> str | None:
        model = self.model.lower()
        if model.startswith("gemini/"):
            return os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if model.startswith("openai/"):
            return os.getenv("OPENAI_API_KEY")
        if model.startswith("anthropic/"):
            return os.getenv("ANTHROPIC_API_KEY")
        return None

    async def available(self) -> bool:
        return settings.cloud_enabled and bool(self._api_key())

    async def chat(self, messages: list[dict[str, str]]) -> ProviderResult:
        try:
            from litellm import acompletion
        except ImportError as exc:
            raise RuntimeError("Cloud AI is enabled but LiteLLM is not installed.") from exc

        api_key = self._api_key()
        if not api_key:
            raise RuntimeError(f"No API key is configured for {self.model!r}.")

        response: Any = await acompletion(
            model=self.model,
            messages=messages,
            temperature=0.2,
            timeout=settings.request_timeout_seconds,
            api_key=api_key,
        )

        content = response.choices[0].message.content
        if not isinstance(content, str) or not content.strip():
            raise RuntimeError(f"Cloud model {self.model!r} returned an empty response.")

        return ProviderResult(answer=content.strip(), provider=self.name, model=self.model)


ollama_provider = OllamaProvider()
litellm_provider = LiteLLMProvider()
