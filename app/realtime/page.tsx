"use client";

import { useEffect, useRef, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  createDemoRealtimeAlert,
  fetchRealtimeAlerts,
  fetchRealtimeEvents,
  fetchRealtimeHealth,
  realtimeStreamUrl,
  updateRealtimeAlertStatus,
} from "@/src/lib/realtime-api";
import type {
  RealtimeEnvelope,
  RealtimeStats,
} from "@/src/types/realtime";

function mergeUniqueById(
  incoming: RealtimeEnvelope[],
  current: RealtimeEnvelope[],
  limit = 100,
): RealtimeEnvelope[] {
  const seen = new Set<string>();
  const merged: RealtimeEnvelope[] = [];

  for (const item of [...incoming, ...current]) {
    const key =
      item.id ??
      `${item.type}-${item.timestamp ?? ""}-${item.title ?? ""}-${merged.length}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    merged.push(item);
  }

  return merged.slice(0, limit);
}

function itemKey(
  item: RealtimeEnvelope,
  index: number,
): string {
  return `${item.id ?? item.type}-${item.timestamp ?? "no-time"}-${index}`;
}

export default function RealtimePage() {
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<RealtimeStats | null>(null);
  const [events, setEvents] = useState<RealtimeEnvelope[]>([]);
  const [alerts, setAlerts] = useState<RealtimeEnvelope[]>([]);
  const [error, setError] = useState("");
  const socketRef = useRef<WebSocket | null>(null);
  const openedOnceRef = useRef(false);

  async function refreshSnapshot() {
    try {
      const [health, eventItems, alertItems] = await Promise.all([
        fetchRealtimeHealth(),
        fetchRealtimeEvents(),
        fetchRealtimeAlerts(),
      ]);

      setStats(health);
      setEvents((current) => mergeUniqueById(eventItems, current));
      setAlerts((current) => mergeUniqueById(alertItems, current));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load realtime data.",
      );
    }
  }

  useEffect(() => {
    refreshSnapshot();

    const socket = new WebSocket(realtimeStreamUrl());
    socketRef.current = socket;

    socket.onopen = () => {
      openedOnceRef.current = true;
      setConnected(true);
      setError("");

      if (socket.readyState === WebSocket.OPEN) {
        socket.send("ping");
      }
    };

    socket.onclose = () => {
      setConnected(false);

      if (!openedOnceRef.current) {
        setError("Realtime WebSocket connection failed.");
      }
    };

    socket.onerror = () => {
      setConnected(false);

      if (!openedOnceRef.current) {
        setError("Realtime WebSocket connection failed.");
      }
    };

    socket.onmessage = (messageEvent) => {
      try {
        const payload = JSON.parse(messageEvent.data) as RealtimeEnvelope;

        if (
          payload.type === "connection.ready" ||
          payload.type === "connection.pong"
        ) {
          setConnected(true);
          setError("");
          return;
        }

        setEvents((current) => mergeUniqueById([payload], current));

        if (payload.type === "alert.created") {
          setAlerts((current) => mergeUniqueById([payload], current));
        }

        refreshSnapshot();
      } catch {
        // Ignore malformed realtime messages.
      }
    };

    const ping = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send("ping");
      }
    }, 15_000);

    return () => {
      window.clearInterval(ping);
      socket.close();
    };
  }, []);

  async function generateDemo() {
    try {
      setError("");
      const alert = await createDemoRealtimeAlert();

      setAlerts((current) => mergeUniqueById([alert], current));
      setEvents((current) => mergeUniqueById([alert], current));
      await refreshSnapshot();
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create demo alert.",
      );
    }
  }

  async function changeAlertStatus(
    alert: RealtimeEnvelope,
    status: string,
  ) {
    if (!alert.id) {
      return;
    }

    try {
      const updated = await updateRealtimeAlertStatus(alert.id, status);

      setAlerts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      await refreshSnapshot();
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update alert status.",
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
              Real-time Operations
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              Live SOC Command Stream
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              WebSocket-powered live alert feed, telemetry stream, and alert
              triage workflow.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={refreshSnapshot}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-cyan-500"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={generateDemo}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500"
            >
              Demo alert
            </button>
          </div>
        </header>

        {error && !connected && (
          <p className="mb-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Metric
            label="Stream"
            value={connected ? "Connected" : "Offline"}
            accent={connected ? "text-green-300" : "text-red-300"}
          />
          <Metric
            label="Live events"
            value={stats?.events ?? events.length}
          />
          <Metric
            label="Open alerts"
            value={stats?.open_alerts ?? 0}
          />
          <Metric
            label="Critical"
            value={stats?.critical_alerts ?? 0}
          />
          <Metric
            label="Clients"
            value={stats?.websocket_clients ?? 0}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-[1fr_460px]">
          <section className="rounded-xl border border-zinc-800 bg-zinc-950">
            <div className="border-b border-zinc-800 p-5">
              <h2 className="text-xl font-semibold">Live alert feed</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Detection and incident updates appear here instantly.
              </p>
            </div>

            <div className="max-h-[720px] space-y-3 overflow-y-auto p-5">
              {alerts.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 p-6 text-zinc-500">
                  No live alerts yet. Ingest a Sysmon encoded PowerShell
                  sample or click Demo alert.
                </p>
              ) : (
                alerts.map((alert, index) => (
                  <AlertCard
                    key={itemKey(alert, index)}
                    alert={alert}
                    onStatusChange={changeAlertStatus}
                  />
                ))
              )}
            </div>
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950">
            <div className="border-b border-zinc-800 p-5">
              <h2 className="text-xl font-semibold">Telemetry stream</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Normalized events and correlation updates.
              </p>
            </div>

            <div className="max-h-[720px] space-y-3 overflow-y-auto p-5">
              {events.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-800 p-6 text-zinc-500">
                  No realtime events observed yet.
                </p>
              ) : (
                events.map((event, index) => (
                  <article
                    key={itemKey(event, index)}
                    className="rounded-lg border border-zinc-800 bg-black p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">
                        {event.title ?? event.type}
                      </p>
                      <span className="rounded bg-zinc-900 px-2 py-1 text-xs text-cyan-300">
                        {event.type}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-zinc-400">
                      {event.summary ?? "No summary available."}
                    </p>

                    <p className="mt-2 text-xs text-zinc-600">
                      {event.timestamp}
                    </p>
                  </article>
                ))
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
  accent = "text-white",
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
    </div>
  );
}

function AlertCard({
  alert,
  onStatusChange,
}: {
  alert: RealtimeEnvelope;
  onStatusChange: (alert: RealtimeEnvelope, status: string) => void;
}) {
  return (
    <article className="rounded-lg border border-zinc-800 bg-black p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{alert.title}</h3>
          <p className="mt-2 text-sm text-zinc-400">
            {alert.summary}
          </p>
        </div>

        <span className="rounded bg-red-950 px-2 py-1 text-xs uppercase text-red-300">
          {alert.severity ?? "unknown"}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {alert.host && (
          <span className="rounded bg-zinc-900 px-2 py-1 text-zinc-300">
            {alert.host}
          </span>
        )}
        {alert.technique_id && (
          <span className="rounded bg-purple-950 px-2 py-1 text-purple-300">
            {alert.technique_id}
          </span>
        )}
        {alert.tactic && (
          <span className="rounded bg-cyan-950 px-2 py-1 text-cyan-300">
            {alert.tactic}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["open", "triaged", "investigating", "resolved"].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onStatusChange(alert, status)}
            className={`rounded-lg border px-3 py-2 text-xs ${
              alert.status === status
                ? "border-cyan-500 bg-cyan-950/30 text-cyan-300"
                : "border-zinc-700 text-zinc-300 hover:border-cyan-600"
            }`}
          >
            {status}
          </button>
        ))}
      </div>
    </article>
  );
}
