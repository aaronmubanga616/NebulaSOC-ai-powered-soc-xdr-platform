"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchIngestionSamples,
  fetchIngestionStats,
  fetchRecentEvents,
  submitTelemetry,
} from "@/src/lib/ingestion-api";
import type {
  IngestionResult,
  IngestionSample,
  IngestionStats,
  StoredIngestionRecord,
  TelemetrySource,
} from "@/src/types/ingestion";

const EMPTY_STATS: IngestionStats = {
  events_ingested: 0,
  detections_generated: 0,
  sources: {},
  buffer_size: 0,
};

export default function IngestionPage() {
  const [samples, setSamples] = useState<IngestionSample[]>([]);
  const [source, setSource] = useState<TelemetrySource>("sysmon");
  const [eventJson, setEventJson] = useState("{}");
  const [stats, setStats] = useState<IngestionStats>(EMPTY_STATS);
  const [recent, setRecent] = useState<StoredIngestionRecord[]>([]);
  const [result, setResult] = useState<IngestionResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const [nextStats, nextRecent] = await Promise.all([
      fetchIngestionStats(),
      fetchRecentEvents(),
    ]);
    setStats(nextStats);
    setRecent(nextRecent);
  }, []);

  useEffect(() => {
    Promise.all([fetchIngestionSamples(), refresh()])
      .then(([loadedSamples]) => {
        setSamples(loadedSamples);
        const first = loadedSamples[0];
        if (first) {
          setSource(first.source);
          setEventJson(JSON.stringify(first.event, null, 2));
        }
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load ingestion service.",
        );
      });
  }, [refresh]);

  function selectSample(sample: IngestionSample) {
    setSource(sample.source);
    setEventJson(JSON.stringify(sample.event, null, 2));
    setResult(null);
    setError("");
  }

  async function ingestEvent() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const raw = JSON.parse(eventJson) as Record<string, unknown>;
      const response = await submitTelemetry(source, raw);
      setResult(response);
      await refresh();
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Ingestion failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 p-6 lg:p-8">
        <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">
          Telemetry Pipeline
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Ingestion &amp; ECS Normalization
        </h1>
        <p className="mt-2 text-zinc-400">
          Submit raw security telemetry, normalize it, and automatically
          evaluate it against detection rules.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Events ingested" value={stats.events_ingested} />
          <Metric
            label="Detections generated"
            value={stats.detections_generated}
          />
          <Metric label="Active sources" value={Object.keys(stats.sources).length} />
          <Metric label="Event buffer" value={stats.buffer_size} />
        </div>

        {error && (
          <p className="mt-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_1.1fr]">
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="text-xl font-semibold">Telemetry Simulator</h2>

            <div className="mt-4 flex flex-wrap gap-2">
              {samples.map((sample) => (
                <button
                  key={sample.name}
                  type="button"
                  onClick={() => selectSample(sample)}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm hover:border-cyan-600"
                >
                  {sample.name}
                </button>
              ))}
            </div>

            <label className="mt-5 block text-sm text-zinc-400">
              Source
            </label>
            <select
              value={source}
              onChange={(event) =>
                setSource(event.target.value as TelemetrySource)
              }
              className="mt-2 w-full rounded-lg border border-zinc-800 bg-zinc-900 p-3"
            >
              {[
                "sysmon",
                "windows_event",
                "auditd",
                "zeek",
                "suricata",
                "cloudtrail",
                "kubernetes_audit",
                "firewall",
              ].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <textarea
              value={eventJson}
              onChange={(event) => setEventJson(event.target.value)}
              spellCheck={false}
              className="mt-4 min-h-96 w-full rounded-lg border border-zinc-800 bg-black p-4 font-mono text-xs outline-none focus:border-cyan-600"
            />

            <button
              type="button"
              onClick={ingestEvent}
              disabled={loading}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? "Ingesting..." : "Ingest Event"}
            </button>

            {result && (
              <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                <p className="text-green-300">Event normalized successfully</p>
                <p className="mt-2 text-sm text-zinc-400">
                  Detections: {result.detections.length} · Kafka:{" "}
                  {result.published_to_kafka ? "published" : "local mode"}
                </p>

                <pre className="mt-4 max-h-80 overflow-auto rounded-lg bg-black p-4 text-xs text-zinc-300">
                  {JSON.stringify(result.normalized, null, 2)}
                </pre>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="text-xl font-semibold">Recent Normalized Events</h2>

            <div className="mt-4 space-y-3">
              {recent.length === 0 && (
                <p className="text-sm text-zinc-500">
                  No events have been ingested during this backend session.
                </p>
              )}

              {recent.map((record, index) => {
                const event = record.event;
                const eventMeta = event.event ?? {};
                const host = event.host?.name ?? event.source?.ip ?? "unknown";

                return (
                  <article
                    key={`${event.id ?? "event"}-${index}`}
                    className="rounded-lg border border-zinc-800 bg-black p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">
                        {String(eventMeta.action ?? eventMeta.dataset ?? "event")}
                      </p>
                      <span className="rounded bg-zinc-900 px-2 py-1 text-xs text-cyan-300">
                        {String(eventMeta.module ?? "unknown")}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-zinc-400">
                      Host/source: {String(host)}
                    </p>

                    <p
                      className={`mt-2 text-sm ${
                        record.detections.length
                          ? "text-red-300"
                          : "text-green-300"
                      }`}
                    >
                      {record.detections.length
                        ? `${record.detections.length} detection(s)`
                        : "No detection matches"}
                    </p>
                  </article>
                );
              })}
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
  value: number;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value.toLocaleString()}</p>
    </div>
  );
}
