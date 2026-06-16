export type AlertSeverity = "critical" | "high" | "medium" | "low";

export interface SecurityAlert {
  id: string;
  title: string;
  source: string;
  severity: AlertSeverity;
  mitreTechnique: string;
  createdAt: string;
  status: "open" | "investigating" | "closed";
}
