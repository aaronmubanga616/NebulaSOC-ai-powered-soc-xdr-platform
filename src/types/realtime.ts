export type RealtimeEventType =
  | "connection.ready"
  | "connection.pong"
  | "telemetry.ingested"
  | "alert.created"
  | "incident.updated";

export interface RealtimeEnvelope {
  id?: string;
  type: RealtimeEventType | string;
  timestamp?: string;
  updated_at?: string;
  severity?: string;
  title?: string;
  summary?: string;
  source?: string;
  event_id?: string;
  incident_id?: string;
  host?: string;
  status?: string;
  technique_id?: string;
  tactic?: string;
  risk_score?: number;
  payload?: Record<string, unknown>;
}

export interface RealtimeStats {
  status: string;
  events: number;
  alerts: number;
  open_alerts: number;
  critical_alerts: number;
  high_alerts: number;
  websocket_clients: number;
}
