import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  IngestionResult,
  IngestionSample,
  IngestionStats,
  StoredIngestionRecord,
  TelemetrySource,
} from "@/src/types/ingestion";

const API_BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem("token");
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const requestUrl = `${API_BASE_URL}${normalizedPath}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(requestUrl, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
      cache: "no-store",
      signal: controller.signal,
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
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error(
        "The ingestion request timed out after 20 seconds. Check the backend terminal and Docker containers.",
      );
    }

    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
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
