import { getApiBaseUrl } from "@/src/lib/api-base";
import type { HuntResult, IocAnalysis, MitreCoverage, MitreTactic, MitreTechnique, SavedHunt } from "@/src/types/investigation";

const API_BASE_URL = getApiBaseUrl();

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (response.status === 401) {
    if (typeof window !== "undefined") { localStorage.removeItem("token"); window.location.href = "/login"; }
    throw new Error("Session expired. Please sign in again.");
  }
  if (!response.ok) {
    const detail = payload?.detail;
    throw new Error(typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : `Request failed (${response.status})`);
  }
  return payload as T;
}

export async function fetchSavedHunts(): Promise<SavedHunt[]> {
  const response = await request<{ items: SavedHunt[] }>("/investigation/hunt/saved");
  return response.items;
}
export async function runHuntSearch(query: string): Promise<HuntResult[]> {
  const response = await request<{ items: HuntResult[] }>("/investigation/hunt/search", { method: "POST", body: JSON.stringify({ query, limit: 50 }) });
  return response.items;
}
export function promoteHuntResult(eventId: string): Promise<{ incident_id: string; status: string }> {
  return request("/investigation/hunt/promote", { method: "POST", body: JSON.stringify({ event_id: eventId, reason: "Promoted from Stage 11 threat hunting console." }) });
}
export function analyzeIoc(value: string, type?: string): Promise<IocAnalysis> {
  return request("/investigation/ioc/analyze", { method: "POST", body: JSON.stringify({ value, type: type || null }) });
}
export async function fetchMitreMatrix(): Promise<MitreTactic[]> {
  const response = await request<{ tactics: MitreTactic[] }>("/investigation/mitre/matrix");
  return response.tactics;
}
export function fetchMitreCoverage(): Promise<MitreCoverage> { return request("/investigation/mitre/coverage"); }
export function fetchMitreTechnique(techniqueId: string): Promise<MitreTechnique & { related_hunts?: SavedHunt[]; recommended_detection_ideas?: string[] }> {
  return request(`/investigation/mitre/techniques/${techniqueId}`);
}
