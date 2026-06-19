export type IncidentStatus =
  | "open"
  | "investigating"
  | "contained"
  | "resolved"
  | "closed";

export interface IncidentTimelineItem {
  id: string;
  timestamp: string;
  type: string;
  title: string;
  description: string;
  severity: string;
  host: string;
  source_ip: string;
  technique_id: string;
  tactic: string;
  event_id: string;
  detection_id: string;
}

export interface CorrelatedIncident {
  id: string;
  title: string;
  summary: string;
  status: IncidentStatus;
  severity: string;
  risk_score: number;
  confidence: number;
  created_at: string;
  updated_at: string;
  first_seen: string;
  last_seen: string;
  hosts: string[];
  users: string[];
  source_ips: string[];
  destination_ips: string[];
  processes: string[];
  techniques: string[];
  tactics: string[];
  detection_ids: string[];
  event_ids: string[];
  alert_count: number;
  timeline: IncidentTimelineItem[];
  recommendations: string[];
}

export interface AttackGraphNode {
  id: string;
  label: string;
  count: number;
  techniques: string[];
  incidents: string[];
}

export interface AttackGraphEdge {
  source: string;
  target: string;
  weight: number;
}

export interface AttackGraphResponse {
  nodes: AttackGraphNode[];
  edges: AttackGraphEdge[];
  incidents: CorrelatedIncident[];
}
