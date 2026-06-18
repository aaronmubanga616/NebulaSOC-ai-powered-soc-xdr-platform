import type {
  StorageHealth,
  StorageSearchResult,
} from "@/src/types/storage";

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

const API_BASE_URL = configuredApiUrl
  .replace(/\/+$/, "")
  .endsWith("/api/v1")
  ? configuredApiUrl.replace(/\/+$/, "")
  : `${configuredApiUrl.replace(/\/+$/, "")}/api/v1`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token =
    typeof window === "undefined" ? null : localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);

  if (response.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok) {
    const detail = payload?.detail;

    throw new Error(
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : `Request failed (${response.status})`,
    );
  }

  return payload as T;
}

export function fetchStorageHealth(): Promise<StorageHealth> {
  return request<StorageHealth>("/storage/health");
}

export function searchStorage(
  query: string,
  limit = 50,
): Promise<StorageSearchResult> {
  return request<StorageSearchResult>("/storage/search", {
    method: "POST",
    body: JSON.stringify({ query, limit }),
  });
}
