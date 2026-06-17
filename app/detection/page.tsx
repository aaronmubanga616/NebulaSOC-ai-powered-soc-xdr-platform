"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  evaluateEvent,
  fetchDetectionRules,
  fetchSampleEvents,
} from "@/src/lib/detection-api";
import type {
  DetectionResult,
  DetectionRule,
  SampleEvent,
} from "@/src/types/detection";

export default function DetectionPage() {
  const [rules, setRules] = useState<DetectionRule[]>([]);
  const [samples, setSamples] = useState<SampleEvent[]>([]);
  const [eventJson, setEventJson] = useState("{}");
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([fetchDetectionRules(), fetchSampleEvents()])
      .then(([loadedRules, loadedSamples]) => {
        setRules(loadedRules);
        setSamples(loadedSamples);
        if (loadedSamples[0]) {
          setEventJson(JSON.stringify(loadedSamples[0].event, null, 2));
        }
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "Could not load detections.",
        );
      });
  }, []);

  async function runDetection() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const event = JSON.parse(eventJson) as Record<string, unknown>;
      setResult(await evaluateEvent(event));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Detection failed.",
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
          Detection Engineering
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Sigma-style Rule Engine
        </h1>
        <p className="mt-2 text-zinc-400">
          Evaluate ECS-like telemetry and inspect MITRE ATT&CK mappings.
        </p>

        {error && (
          <p className="mt-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              Active Rules ({rules.length})
            </h2>

            {rules.map((rule) => (
              <article
                key={rule.id}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{rule.title}</h3>
                    <p className="mt-1 text-sm text-zinc-400">
                      {rule.description}
                    </p>
                  </div>
                  <span className="rounded border border-red-900 bg-red-950/30 px-2 py-1 text-xs uppercase text-red-300">
                    {rule.severity}
                  </span>
                </div>

                <div className="mt-4 flex gap-4 text-sm">
                  <span className="text-purple-300">
                    {rule.technique_id}
                  </span>
                  <span className="text-zinc-400">{rule.tactic}</span>
                  <span className="text-zinc-500">{rule.log_source}</span>
                </div>
              </article>
            ))}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="text-xl font-semibold">Event Evaluation Lab</h2>

            <div className="mt-4 flex flex-wrap gap-2">
              {samples.map((sample) => (
                <button
                  key={sample.name}
                  type="button"
                  onClick={() => {
                    setEventJson(JSON.stringify(sample.event, null, 2));
                    setResult(null);
                  }}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm hover:border-cyan-600"
                >
                  {sample.name}
                </button>
              ))}
            </div>

            <textarea
              value={eventJson}
              onChange={(event) => setEventJson(event.target.value)}
              spellCheck={false}
              className="mt-4 min-h-80 w-full rounded-lg border border-zinc-800 bg-black p-4 font-mono text-xs outline-none focus:border-cyan-600"
            />

            <button
              type="button"
              onClick={runDetection}
              disabled={loading}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? "Evaluating..." : "Run Detection"}
            </button>

            {result && (
              <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                <p className={result.matched ? "text-red-300" : "text-green-300"}>
                  {result.matched
                    ? `${result.count} detection rule(s) matched`
                    : "No detection rules matched"}
                </p>

                {result.detections.map((detection) => (
                  <div
                    key={detection.id}
                    className="mt-3 rounded-lg bg-black p-4"
                  >
                    <p className="font-medium">{detection.rule.title}</p>
                    <p className="mt-1 text-sm text-zinc-400">
                      Host: {detection.host} · MITRE:{" "}
                      {detection.rule.technique_id} · Confidence:{" "}
                      {Math.round(detection.confidence * 100)}%
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
