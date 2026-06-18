import type { DashboardMetrics, SecurityAlert } from "@/src/types/alert";

const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

const normalizedApiUrl = configuredApiUrl.replace(/\/+$/, "");

export const API_BASE_URL = normalizedApiUrl.endsWith("/api/v1")
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api/v1`;

export const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? "ws://127.0.0.1:8000";

type ApiErrorPayload = {
  detail?: unknown;
};

function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem("token");
}

function getApiErrorMessage(
  payload: ApiErrorPayload | null,
  status: number,
): string {
  const detail = payload?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (
          item &&
          typeof item === "object" &&
          "msg" in item &&
          typeof item.msg === "string"
        ) {
          return item.msg;
        }

        return JSON.stringify(item);
      })
      .join(", ");
  }

  if (detail && typeof detail === "object") {
    return JSON.stringify(detail);
  }

  return `API request failed (${status})`;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12_000);
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const requestUrl = `${API_BASE_URL}${normalizedPath}`;

  try {
    console.log("[NebulaSOC API Request]", requestUrl);

    const response = await fetch(requestUrl, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const payload = (await response
      .json()
      .catch(() => null)) as ApiErrorPayload | null;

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
      const message = getApiErrorMessage(payload, response.status);

      console.error("[NebulaSOC API Error]", {
        url: requestUrl,
        status: response.status,
        payload,
      });

      throw new Error(message);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error(
        `The backend did not respond within 12 seconds. Check http://127.0.0.1:8000/health.`,
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        `Cannot connect to the NebulaSOC backend at ${API_BASE_URL}. Make sure the backend is running and CORS allows the frontend address.`,
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function loginRequest(email: string, password: string) {
  return apiFetch<{
    access_token: string;
    token_type: string;
    user: Record<string, string>;
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export const fetchAlerts = () =>
  apiFetch<SecurityAlert[]>("/alerts?limit=50");

export const fetchMetrics = () =>
  apiFetch<DashboardMetrics>("/metrics");

export const fetchIncidents = () =>
  apiFetch<Array<Record<string, unknown>>>("/incidents");

export const runHuntRequest = (query: string) =>
  apiFetch<Record<string, unknown>>("/hunt", {
    method: "POST",
    body: JSON.stringify({ query }),
  });

export const lookupIOCRequest = (value: string) =>
  apiFetch<Record<string, unknown>>("/ioc/lookup", {
    method: "POST",
    body: JSON.stringify({ value }),
  });

export const chatRequest = (message: string) =>
  apiFetch<{
    answer: string;
    confidence: number;
    sources: string[];
  }>("/assistant/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
  });
