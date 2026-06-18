import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  DetectionResult,
  DetectionRule,
  SampleEvent,
} from "@/src/types/detection";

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

  const response = await fetch(requestUrl, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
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

export async function fetchDetectionRules(): Promise<DetectionRule[]> {
  const response = await request<{ items: DetectionRule[] }>(
    "/detections/rules",
  );

  return response.items;
}

export async function fetchSampleEvents(): Promise<SampleEvent[]> {
  const response = await request<{ items: SampleEvent[] }>(
    "/detections/sample-events",
  );

  return response.items;
}

export function evaluateEvent(
  event: Record<string, unknown>,
): Promise<DetectionResult> {
  return request<DetectionResult>("/detections/evaluate", {
    method: "POST",
    body: JSON.stringify({ event }),
  });
}
