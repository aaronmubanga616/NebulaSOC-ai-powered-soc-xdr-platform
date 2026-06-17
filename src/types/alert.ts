export type AlertSeverity = "critical" | "high" | "medium" | "low";
export type AlertStatus = "open" | "investigating" | "closed";

export interface SecurityAlert {
  id: string;
  title: string;
  source: string;
  severity: AlertSeverity;
  mitreTechnique: string;
  createdAt: string;
  status: AlertStatus;
  host?: string;
  description?: string;
}

export interface DashboardMetrics {
  eventsPerSecond: number;
  criticalAlerts: number;
  activeIncidents: number;
  blockedThreats: number;
  telemetrySources: number;
  detectionRules: number;
  autoResolvedPercent: number;
  aiConfidencePercent: number;
  timestamp: string;
}
