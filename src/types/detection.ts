export interface DetectionRule {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  tactic: string;
  technique_id: string;
  log_source: string;
  conditions: Record<string, unknown>;
  enabled: boolean;
}

export interface DetectionMatch {
  id: string;
  rule: DetectionRule;
  host: string;
  event_id: string;
  timestamp: string;
  status: string;
  confidence: number;
}

export interface DetectionResult {
  matched: boolean;
  count: number;
  detections: DetectionMatch[];
}

export interface SampleEvent {
  name: string;
  event: Record<string, unknown>;
}
