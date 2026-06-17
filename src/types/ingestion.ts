export type TelemetrySource =
  | "sysmon"
  | "windows_event"
  | "auditd"
  | "zeek"
  | "suricata"
  | "cloudtrail"
  | "kubernetes_audit"
  | "firewall";

export interface IngestionSample {
  name: string;
  source: TelemetrySource;
  event: Record<string, unknown>;
}

export interface IngestionStats {
  events_ingested: number;
  detections_generated: number;
  sources: Record<string, number>;
  buffer_size: number;
}

export interface IngestionResult {
  normalized: Record<string, unknown>;
  detections: Array<{
    id: string;
    host: string;
    confidence: number;
    rule: {
      title: string;
      severity: string;
      technique_id: string;
    };
  }>;
  published_to_kafka: boolean;
  kafka_error: string | null;
}

export interface StoredIngestionRecord {
  event: Record<string, any>;
  detections: IngestionResult["detections"];
}
