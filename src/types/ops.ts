export interface OpsStatus {
  status: string;
  service: string;
  time: string;
  uptime_seconds: number;
  host: { hostname: string; python: string; system: string; release: string };
  runtime: { environment: string; api_prefix: string; gateway: string };
  features: Record<string, boolean>;
}

export interface OpsCheck {
  name: string;
  status: "healthy" | "degraded" | "unavailable";
  url: string;
  status_code?: number;
  latency_ms: number;
  message: string;
}

export interface OpsDeepHealth {
  status: "healthy" | "degraded";
  checked_at: string;
  checks: OpsCheck[];
  summary: { total: number; healthy: number; degraded: number; unavailable: number };
}

export interface OpsRunbookSection { name: string; commands: string[] }
export interface OpsRunbook { title: string; sections: OpsRunbookSection[] }
export interface OpsRelease { name: string; stage: number; stage_name: string; version: string; build: string; capabilities: string[] }
