import { getApiBaseUrl } from "@/src/lib/api-base";
import type {
  AttackGraphResponse,
  CorrelatedIncident,
  IncidentStatus,
} from "@/src/types/correlation";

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

export async function fetchCorrelatedIncidents(): Promise<CorrelatedIncident[]> {
  const response = await request<{ items: CorrelatedIncident[] }>(
    "/correlation/incidents?limit=100",
  );

  return response.items;
}

export function fetchCorrelatedIncident(
  incidentId: string,
): Promise<CorrelatedIncident> {
  return request<CorrelatedIncident>(
    `/correlation/incidents/${encodeURIComponent(incidentId)}`,
  );
}

export function updateIncidentStatus(
  incidentId: string,
  status: IncidentStatus,
): Promise<CorrelatedIncident> {
  return request<CorrelatedIncident>(
    `/correlation/incidents/${encodeURIComponent(incidentId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
}

export function fetchAttackGraph(): Promise<AttackGraphResponse> {
  return request<AttackGraphResponse>("/correlation/attack-graph");
}
