"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchAuditEvents,
  fetchSecurityHealth,
  fetchSecurityMe,
  fetchSecurityPolicies,
} from "@/src/lib/security-api";
import type {
  AuditEvent,
  SecurityHealth,
  SecurityPolicy,
  SecurityPrincipal,
} from "@/src/types/security";

export default function SecurityPage() {
  const [health, setHealth] = useState<SecurityHealth | null>(null);
  const [principal, setPrincipal] = useState<SecurityPrincipal | null>(null);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [policies, setPolicies] = useState<SecurityPolicy[]>([]);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      const [securityHealth, me, auditEvents, policyItems] = await Promise.all([
        fetchSecurityHealth(),
        fetchSecurityMe(),
        fetchAuditEvents(),
        fetchSecurityPolicies(),
      ]);

      setHealth(securityHealth);
      setPrincipal(me);
      setAudit(auditEvents);
      setPolicies(policyItems);
      setError("");
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load security status.",
      );
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">
              Security Hardening
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Security Control Center
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              Monitor audit logs, RBAC identity, rate limits, and defensive API
              controls.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-cyan-500"
          >
            Refresh
          </button>
        </header>

        {error && (
          <p className="mb-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Audit events"
            value={health?.audit.total_events ?? 0}
          />
          <Metric
            label="Failed requests"
            value={health?.audit.failed_requests ?? 0}
          />
          <Metric
            label="Write operations"
            value={health?.audit.write_operations ?? 0}
          />
          <Metric
            label="Rate limit"
            value={
              health
                ? `${health.rate_limit_requests}/${health.rate_limit_window_seconds}s`
                : "—"
            }
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <aside className="space-y-6">
            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-xl font-semibold">Current principal</h2>

              <div className="mt-4 space-y-3 text-sm">
                <Row
                  label="Subject"
                  value={principal?.subject ?? "unknown"}
                />
                <Row
                  label="Email"
                  value={principal?.email ?? "not present"}
                />
                <Row
                  label="Roles"
                  value={principal?.roles.join(", ") ?? "none"}
                />
              </div>

              <h3 className="mt-5 font-semibold">Permissions</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {principal?.permissions.length ? (
                  principal.permissions.map((permission) => (
                    <span
                      key={permission}
                      className="rounded bg-cyan-950 px-2 py-1 text-xs text-cyan-300"
                    >
                      {permission}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-zinc-500">
                    No permissions detected.
                  </span>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-xl font-semibold">Policies</h2>

              <div className="mt-4 space-y-3">
                {policies.map((policy) => (
                  <article
                    key={policy.name}
                    className="rounded-lg border border-zinc-800 bg-black p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-medium">{policy.name}</h3>
                      <span className="rounded bg-zinc-900 px-2 py-1 text-xs uppercase text-green-300">
                        {policy.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-zinc-400">
                      {policy.details}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </aside>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950">
            <div className="border-b border-zinc-800 p-5">
              <h2 className="text-xl font-semibold">Recent audit log</h2>
              <p className="mt-1 text-sm text-zinc-500">
                API activity recorded by the audit middleware.
              </p>
            </div>

            <div className="max-h-[760px] overflow-y-auto p-5">
              {audit.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 p-6 text-zinc-500">
                  No audit events yet. Refresh pages or call backend endpoints
                  to generate events.
                </p>
              ) : (
                <div className="space-y-3">
                  {audit.map((event) => (
                    <article
                      key={event.id}
                      className="rounded-lg border border-zinc-800 bg-black p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">
                            {event.method} {event.path}
                          </p>
                          <p className="mt-1 text-sm text-zinc-500">
                            {event.actor} · {event.client_ip}
                          </p>
                        </div>

                        <span
                          className={`rounded px-2 py-1 text-xs ${
                            event.status_code >= 400
                              ? "bg-red-950 text-red-300"
                              : "bg-green-950 text-green-300"
                          }`}
                        >
                          {event.status_code}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-zinc-600">
                        {event.timestamp} · {event.action}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-zinc-900 pb-3">
      <span className="text-zinc-500">{label}</span>
      <span className="text-right text-zinc-200">{value}</span>
    </div>
  );
}
