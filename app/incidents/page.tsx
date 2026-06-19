"use client";

import { useEffect, useMemo, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchCorrelatedIncidents,
  updateIncidentStatus,
} from "@/src/lib/correlation-api";
import type {
  CorrelatedIncident,
  IncidentStatus,
} from "@/src/types/correlation";

const STATUSES: IncidentStatus[] = [
  "open",
  "investigating",
  "contained",
  "resolved",
];

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<CorrelatedIncident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      const items = await fetchCorrelatedIncidents();
      setIncidents(items);

      if (!selectedId && items[0]) {
        setSelectedId(items[0].id);
      }
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load correlated incidents.",
      );
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const selected = useMemo(
    () => incidents.find((item) => item.id === selectedId) ?? incidents[0],
    [incidents, selectedId],
  );

  async function changeStatus(
    incident: CorrelatedIncident,
    status: IncidentStatus,
  ) {
    try {
      const updated = await updateIncidentStatus(incident.id, status);
      setIncidents((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update incident status.",
      );
    }
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">
              Incident Response
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Correlated Incidents
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              Detection matches are grouped by host, user, source IP,
              technique, and ATT&amp;CK tactic.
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

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Total incidents"
            value={incidents.length}
          />
          <Metric
            label="Open"
            value={incidents.filter((item) => item.status === "open").length}
          />
          <Metric
            label="Critical/high"
            value={
              incidents.filter((item) =>
                ["critical", "high"].includes(item.severity),
              ).length
            }
          />
          <Metric
            label="Avg risk"
            value={
              incidents.length
                ? Math.round(
                    incidents.reduce(
                      (total, item) => total + item.risk_score,
                      0,
                    ) / incidents.length,
                  )
                : 0
            }
          />
        </section>

        {incidents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950 p-8 text-zinc-400">
            No correlated incidents yet. Go to Telemetry Ingestion and submit
            a sample such as “Sysmon encoded PowerShell” to generate a
            detection and incident.
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[430px_1fr]">
            <section className="space-y-3">
              {incidents.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  onClick={() => setSelectedId(incident.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selected?.id === incident.id
                      ? "border-cyan-500 bg-cyan-950/20"
                      : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold">
                      {incident.title}
                    </h2>
                    <span className="rounded bg-zinc-900 px-2 py-1 text-xs uppercase text-red-300">
                      {incident.severity}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-zinc-400">
                    Risk {incident.risk_score} · {incident.alert_count} alert(s)
                  </p>

                  <p className="mt-2 text-xs text-zinc-500">
                    {incident.status} · {incident.techniques.join(", ")}
                  </p>
                </button>
              ))}
            </section>

            {selected && (
              <IncidentDetail
                incident={selected}
                onStatusChange={changeStatus}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-bold">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function IncidentDetail({
  incident,
  onStatusChange,
}: {
  incident: CorrelatedIncident;
  onStatusChange: (
    incident: CorrelatedIncident,
    status: IncidentStatus,
  ) => void;
}) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950">
      <div className="border-b border-zinc-800 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">{incident.title}</h2>
            <p className="mt-2 text-zinc-400">{incident.summary}</p>
          </div>

          <div className="rounded-lg bg-black p-4">
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              Risk score
            </p>
            <p className="mt-1 text-3xl font-bold text-red-300">
              {incident.risk_score}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => onStatusChange(incident, status)}
              className={`rounded-lg border px-3 py-2 text-sm ${
                incident.status === status
                  ? "border-cyan-500 bg-cyan-950/30 text-cyan-300"
                  : "border-zinc-700 hover:border-cyan-600"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <EntityBlock
          title="Affected hosts"
          items={incident.hosts}
        />
        <EntityBlock
          title="Source IPs"
          items={incident.source_ips}
        />
        <EntityBlock
          title="Users"
          items={incident.users}
        />
        <EntityBlock
          title="Processes"
          items={incident.processes}
        />
      </div>

      <div className="border-t border-zinc-800 p-5">
        <h3 className="font-semibold">ATT&amp;CK path</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {incident.tactics.map((tactic) => (
            <span
              key={tactic}
              className="rounded-lg border border-purple-900 bg-purple-950/30 px-3 py-2 text-sm text-purple-300"
            >
              {tactic}
            </span>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {incident.techniques.map((technique) => (
            <span
              key={technique}
              className="rounded-lg border border-zinc-800 bg-black px-3 py-2 text-sm text-zinc-300"
            >
              {technique}
            </span>
          ))}
        </div>
      </div>

      <div className="border-t border-zinc-800 p-5">
        <h3 className="font-semibold">Incident timeline</h3>
        <div className="mt-4 space-y-3">
          {incident.timeline.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-zinc-800 bg-black p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{item.title}</p>
                <span className="text-sm text-purple-300">
                  {item.technique_id}
                </span>
              </div>
              <p className="mt-2 text-sm text-zinc-400">
                {item.description}
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                {item.timestamp}
              </p>
            </article>
          ))}
        </div>
      </div>

      <div className="border-t border-zinc-800 p-5">
        <h3 className="font-semibold">Recommended response</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-300">
          {incident.recommendations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function EntityBlock({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black p-4">
      <p className="text-sm text-zinc-400">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.length === 0 ? (
          <span className="text-sm text-zinc-600">None observed</span>
        ) : (
          items.map((item) => (
            <span
              key={item}
              className="rounded bg-zinc-900 px-2 py-1 text-xs text-zinc-300"
            >
              {item}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
