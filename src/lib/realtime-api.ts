import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  RealtimeEnvelope,
  RealtimeStats,
} from "@/src/types/realtime";

const API_BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem("token");
}

function getWebSocketBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_WS_URL?.trim() || "ws://127.0.0.1:8000";

  return configured.replace(/\/+$/, "");
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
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

export function realtimeStreamUrl(): string {
  return `${getWebSocketBaseUrl()}/api/v1/realtime/stream`;
}

export function fetchRealtimeHealth(): Promise<RealtimeStats> {
  return request<RealtimeStats>("/realtime/health");
}

export async function fetchRealtimeEvents(): Promise<RealtimeEnvelope[]> {
  const response = await request<{ items: RealtimeEnvelope[] }>(
    "/realtime/events?limit=100",
  );

  return response.items;
}

export async function fetchRealtimeAlerts(): Promise<RealtimeEnvelope[]> {
  const response = await request<{ items: RealtimeEnvelope[] }>(
    "/realtime/alerts?limit=100",
  );

  return response.items;
}

export function createDemoRealtimeAlert(): Promise<RealtimeEnvelope> {
  return request<RealtimeEnvelope>("/realtime/demo", {
    method: "POST",
  });
}

export function updateRealtimeAlertStatus(
  alertId: string,
  status: string,
): Promise<RealtimeEnvelope> {
  return request<RealtimeEnvelope>(
    `/realtime/alerts/${encodeURIComponent(alertId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
}
