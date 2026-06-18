from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import httpx

from .config import settings


@dataclass(frozen=True)
class ProviderResult:
    answer: str
    provider: str
    model: str


class OllamaProvider:
    name = "ollama"

    async def available(self) -> bool:
        if not settings.ollama_enabled:
            return False

        try:
            async with httpx.AsyncClient(
                timeout=5.0,
            ) as client:
                response = await client.get(
                    f"{settings.ollama_url.rstrip('/')}/api/tags"
                )
                return response.is_success
        except Exception:
            return False

    async def chat(
        self,
        messages: list[dict[str, str]],
    ) -> ProviderResult:
        url = f"{settings.ollama_url.rstrip('/')}/api/chat"

        async with httpx.AsyncClient(
            timeout=settings.request_timeout_seconds,
        ) as client:
            response = await client.post(
                url,
                json={
                    "model": settings.ollama_model,
                    "messages": messages,
                    "stream": False,
                    "options": {
                        "temperature": 0.2,
                    },
                },
            )
            response.raise_for_status()
            payload = response.json()

        message = payload.get("message", {})
        content = message.get("content")

        if not isinstance(content, str) or not content.strip():
            raise RuntimeError("Ollama returned an empty response.")

        return ProviderResult(
            answer=content.strip(),
            provider=self.name,
            model=settings.ollama_model,
        )


class LiteLLMProvider:
    name = "litellm"

    async def available(self) -> bool:
        return settings.cloud_enabled

    async def chat(
        self,
        messages: list[dict[str, str]],
    ) -> ProviderResult:
        try:
            from litellm import acompletion
        except ImportError as exc:
            raise RuntimeError(
                "Cloud AI is enabled but LiteLLM is not installed."
            ) from exc

        response: Any = await acompletion(
            model=settings.cloud_model,
            messages=messages,
            temperature=0.2,
            timeout=settings.request_timeout_seconds,
        )

        content = response.choices[0].message.content

        if not isinstance(content, str) or not content.strip():
            raise RuntimeError("Cloud model returned an empty response.")

        return ProviderResult(
            answer=content.strip(),
            provider=self.name,
            model=settings.cloud_model,
        )


ollama_provider = OllamaProvider()
litellm_provider = LiteLLMProvider()
