export interface SecurityHealth {
  status: string;
  security_headers_enabled: boolean;
  audit_enabled: boolean;
  rate_limit_enabled: boolean;
  rate_limit_requests: number;
  rate_limit_window_seconds: number;
  audit: {
    total_events: number;
    failed_requests: number;
    write_operations: number;
    max_events: number;
  };
}

export interface SecurityPrincipal {
  authenticated: boolean;
  subject: string;
  email?: string | null;
  roles: string[];
  permissions: string[];
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  path: string;
  method: string;
  status_code: number;
  client_ip: string;
  user_agent?: string | null;
  details?: Record<string, unknown>;
}

export interface SecurityPolicy {
  name: string;
  status: string;
  details: string;
}
