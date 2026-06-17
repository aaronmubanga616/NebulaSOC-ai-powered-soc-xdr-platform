import type {
  DetectionResult,
  DetectionRule,
  SampleEvent,
} from "@/src/types/detection";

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

export async function fetchDetectionRules() {
  const response = await request<{ items: DetectionRule[] }>(
    "/detections/rules",
  );
  return response.items;
}

export async function fetchSampleEvents() {
  const response = await request<{ items: SampleEvent[] }>(
    "/detections/sample-events",
  );
  return response.items;
}

export function evaluateEvent(event: Record<string, unknown>) {
  return request<DetectionResult>("/detections/evaluate", {
    method: "POST",
    body: JSON.stringify({ event }),
  });
}
