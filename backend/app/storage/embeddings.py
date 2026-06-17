from __future__ import annotations

import hashlib
import math


def deterministic_embedding(text: str, dimensions: int = 64) -> list[float]:
    """
    Lightweight deterministic embedding for local development.

    This is intentionally not an ML model. It gives the storage and vector
    pipeline a stable numeric representation until a real embedding provider
    is connected in the AI/RAG stage.
    """
    vector = [0.0] * dimensions

    for token in text.lower().split():
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        index = int.from_bytes(digest[:4], "big") % dimensions
        sign = -1.0 if digest[4] % 2 else 1.0
        vector[index] += sign

    magnitude = math.sqrt(sum(value * value for value in vector))
    if magnitude == 0:
        return vector

    return [value / magnitude for value in vector]
