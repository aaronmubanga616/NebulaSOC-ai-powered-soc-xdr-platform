import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  OpsDeepHealth,
  OpsRelease,
  OpsRunbook,
  OpsStatus,
} from "@/src/types/ops";

const API_BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(path: string, timeoutMs = 8000): Promise<T> {
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const controller = new AbortController();

  const timeout = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
    });

    const payload = await response.json().catch(() => null);

    if (response.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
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
  } catch (cause: unknown) {
    if (cause instanceof DOMException && cause.name === "AbortError") {
      throw new Error(
        `Operations API timed out while loading ${normalizedPath}. Check that the backend ops router is registered and rebuilt.`,
      );
    }

    throw cause;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function fetchOpsStatus(): Promise<OpsStatus> {
  return request("/ops/status");
}

export function fetchOpsDeepHealth(): Promise<OpsDeepHealth> {
  return request("/ops/health/deep", 10000);
}

export function fetchOpsRunbook(): Promise<OpsRunbook> {
  return request("/ops/runbook");
}

export function fetchOpsRelease(): Promise<OpsRelease> {
  return request("/ops/release");
}
