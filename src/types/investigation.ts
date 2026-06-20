export interface SavedHunt { id: string; name: string; query: string; description: string; technique_id: string; }
export interface HuntResult { id: string; timestamp: string; source: string; host: string; user: string; event_type: string; summary: string; technique_id: string; tactic: string; severity: string; risk_score: number; fields: Record<string, unknown>; }
export interface IocAnalysis { id: string; value: string; type: string; verdict: string; risk_score: number; confidence: number; reasons: string[]; recommended_actions: string[]; related_events: HuntResult[]; checked_at: string; }
export interface MitreTechnique { id: string; name: string; tactic: string; description: string; severity: string; detections: number; incidents: number; coverage: string; }
export interface MitreTactic { name: string; techniques: MitreTechnique[]; }
export interface MitreCoverage { covered: number; partial: number; gaps: number; total: number; coverage_percent: number; top_gaps: MitreTechnique[]; }
