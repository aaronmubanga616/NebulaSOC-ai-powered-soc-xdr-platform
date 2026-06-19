import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  AuditEvent,
  SecurityHealth,
  SecurityPolicy,
  SecurityPrincipal,
} from "@/src/types/security";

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

export function fetchSecurityHealth(): Promise<SecurityHealth> {
  return request<SecurityHealth>("/security/health");
}

export function fetchSecurityMe(): Promise<SecurityPrincipal> {
  return request<SecurityPrincipal>("/security/me");
}

export async function fetchAuditEvents(): Promise<AuditEvent[]> {
  const response = await request<{
    items: AuditEvent[];
  }>("/security/audit?limit=100");

  return response.items;
}

export async function fetchSecurityPolicies(): Promise<SecurityPolicy[]> {
  const response = await request<{
    policies: SecurityPolicy[];
  }>("/security/policies");

  return response.policies;
}
