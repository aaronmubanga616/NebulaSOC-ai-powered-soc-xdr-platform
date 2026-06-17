import type {
  IngestionResult,
  IngestionSample,
  IngestionStats,
  StoredIngestionRecord,
  TelemetrySource,
} from "@/src/types/ingestion";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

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
      window.location.href = "/login";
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

export async function fetchIngestionSamples(): Promise<IngestionSample[]> {
  const response = await request<{ items: IngestionSample[] }>(
    "/ingestion/samples",
  );
  return response.items;
}

export function fetchIngestionStats(): Promise<IngestionStats> {
  return request<IngestionStats>("/ingestion/stats");
}

export async function fetchRecentEvents(): Promise<StoredIngestionRecord[]> {
  const response = await request<{ items: StoredIngestionRecord[] }>(
    "/ingestion/events?limit=25",
  );
  return response.items;
}

export function submitTelemetry(
  source: TelemetrySource,
  event: Record<string, unknown>,
): Promise<IngestionResult> {
  return request<IngestionResult>("/ingestion/events", {
    method: "POST",
    body: JSON.stringify({ source, event }),
  });
}
