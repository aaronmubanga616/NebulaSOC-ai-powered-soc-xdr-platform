"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchOpsDeepHealth,
  fetchOpsRelease,
  fetchOpsRunbook,
  fetchOpsStatus,
} from "@/src/lib/ops-api";
import type {
  OpsDeepHealth,
  OpsRelease,
  OpsRunbook,
  OpsStatus,
} from "@/src/types/ops";

type LoadError = {
  section: string;
  message: string;
};

export default function OpsPage() {
  const [status, setStatus] = useState<OpsStatus | null>(null);
  const [health, setHealth] = useState<OpsDeepHealth | null>(null);
  const [runbook, setRunbook] = useState<OpsRunbook | null>(null);
  const [release, setRelease] = useState<OpsRelease | null>(null);
  const [errors, setErrors] = useState<LoadError[]>([]);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    setErrors([]);

    const results = await Promise.allSettled([
      fetchOpsStatus(),
      fetchOpsDeepHealth(),
      fetchOpsRunbook(),
      fetchOpsRelease(),
    ]);

    const nextErrors: LoadError[] = [];

    if (results[0].status === "fulfilled") {
      setStatus(results[0].value);
    } else {
      nextErrors.push({
        section: "Status",
        message: errorMessage(results[0].reason),
      });
    }

    if (results[1].status === "fulfilled") {
      setHealth(results[1].value);
    } else {
      nextErrors.push({
        section: "Deep health",
        message: errorMessage(results[1].reason),
      });
    }

    if (results[2].status === "fulfilled") {
      setRunbook(results[2].value);
    } else {
      nextErrors.push({
        section: "Runbook",
        message: errorMessage(results[2].reason),
      });
    }

    if (results[3].status === "fulfilled") {
      setRelease(results[3].value);
    } else {
      nextErrors.push({
        section: "Release",
        message: errorMessage(results[3].reason),
      });
    }

    setErrors(nextErrors);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  const uptime = status
    ? `${Math.floor(status.uptime_seconds / 60)}m ${status.uptime_seconds % 60}s`
    : "—";

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.28em] text-cyan-400">
              Production Readiness
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Operations Console
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              Monitor runtime health, release metadata, service checks, and the
              runbook for operating NebulaSOC.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium transition hover:border-cyan-500 hover:bg-cyan-950/20 disabled:opacity-60"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {errors.length > 0 && (
          <section className="mb-6 rounded-xl border border-red-900 bg-red-950/40 p-4 text-red-200">
            <h2 className="font-semibold">Some Operations API calls failed</h2>
            <div className="mt-3 space-y-2 text-sm">
              {errors.map((error) => (
                <p key={`${error.section}-${error.message}`}>
                  <span className="font-semibold">{error.section}:</span>{" "}
                  {error.message}
                </p>
              ))}
            </div>
            <p className="mt-3 text-sm text-red-300/80">
              Run TEST_STAGE12_OPERATIONS.ps1 to confirm the backend ops router
              is registered and the backend was rebuilt.
            </p>
          </section>
        )}

        <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Metric label="Runtime" value={status?.runtime.environment ?? "—"} />
          <Metric label="Uptime" value={uptime} />
          <Metric label="Deep health" value={health?.status ?? "—"} />
          <Metric label="Stage" value={release ? `Stage ${release.stage}` : "—"} />
        </section>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-950/80">
            <div className="border-b border-zinc-800 p-5">
              <h2 className="text-xl font-semibold">Service checks</h2>
              <p className="mt-1 text-sm text-zinc-500">
                API-level checks from inside the backend container.
              </p>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-2">
              {health?.checks?.length ? (
                health.checks.map((check) => (
                  <article
                    key={`${check.name}-${check.url}`}
                    className="rounded-xl border border-zinc-800 bg-black p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold capitalize">{check.name}</h3>
                        <p className="mt-1 break-all text-xs text-zinc-500">
                          {check.url}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-1 text-xs font-semibold uppercase ${statusClass(
                          check.status,
                        )}`}
                      >
                        {check.status}
                      </span>
                    </div>

                    <p className="mt-4 text-sm text-zinc-400">
                      {check.status_code ? `HTTP ${check.status_code} · ` : ""}
                      {check.latency_ms}ms
                    </p>

                    {check.message && (
                      <p className="mt-2 line-clamp-3 text-xs text-zinc-600">
                        {check.message}
                      </p>
                    )}
                  </article>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-500 md:col-span-2">
                  No service checks loaded yet. Click Refresh or test the Ops
                  API from PowerShell.
                </p>
              )}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5">
              <h2 className="text-xl font-semibold">Release</h2>
              <div className="mt-4 space-y-3 text-sm">
                <Info label="Name" value={release?.name ?? "—"} />
                <Info label="Version" value={release?.version ?? "—"} />
                <Info label="Build" value={release?.build ?? "—"} />
                <Info label="Stage" value={release?.stage_name ?? "—"} />
              </div>
            </section>

            <section className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5">
              <h2 className="text-xl font-semibold">Enabled features</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(status?.features ?? {}).length ? (
                  Object.entries(status?.features ?? {}).map(([key, enabled]) => (
                    <span
                      key={key}
                      className={`rounded-md px-2 py-1 text-xs font-semibold uppercase ${
                        enabled
                          ? "bg-green-950 text-green-300"
                          : "bg-zinc-900 text-zinc-500"
                      }`}
                    >
                      {key.replaceAll("_", " ")}
                    </span>
                  ))
                ) : (
                  <p className="text-sm text-zinc-500">No feature data loaded.</p>
                )}
              </div>
            </section>
          </aside>
        </div>

        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/80">
          <div className="border-b border-zinc-800 p-5">
            <h2 className="text-xl font-semibold">
              {runbook?.title ?? "Production Runbook"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Commands for running the Docker production stack.
            </p>
          </div>

          <div className="grid gap-4 p-5 lg:grid-cols-2">
            {runbook?.sections?.length ? (
              runbook.sections.map((section) => (
                <article
                  key={section.name}
                  className="rounded-xl border border-zinc-800 bg-black p-4"
                >
                  <h3 className="font-semibold">{section.name}</h3>
                  <div className="mt-3 space-y-2">
                    {section.commands.map((command) => (
                      <code
                        key={command}
                        className="block overflow-x-auto rounded-lg bg-zinc-950 p-3 text-xs text-zinc-300"
                      >
                        {command}
                      </code>
                    ))}
                  </div>
                </article>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-500 lg:col-span-2">
                Runbook has not loaded yet.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function errorMessage(cause: unknown) {
  return cause instanceof Error ? cause.message : "Unknown error.";
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-2xl font-bold capitalize">{value}</p>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-zinc-900 pb-2 last:border-0">
      <span className="text-zinc-500">{label}</span>
      <span className="text-right text-zinc-200">{value}</span>
    </div>
  );
}

function statusClass(status: string) {
  if (status === "healthy") {
    return "bg-green-950 text-green-300";
  }

  if (status === "degraded") {
    return "bg-yellow-950 text-yellow-300";
  }

  return "bg-red-950 text-red-300";
}
