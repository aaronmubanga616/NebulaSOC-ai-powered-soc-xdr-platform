"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import { fetchAttackGraph } from "@/src/lib/correlation-api";
import type { AttackGraphResponse } from "@/src/types/correlation";

export default function AttackGraphPage() {
  const [graph, setGraph] = useState<AttackGraphResponse | null>(null);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      setGraph(await fetchAttackGraph());
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load attack graph.",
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
              Attack Chain
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              MITRE ATT&amp;CK Graph
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              Visualize the tactic path reconstructed from correlated
              incidents.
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

        {!graph || graph.nodes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950 p-8 text-zinc-400">
            No attack graph yet. Ingest telemetry that triggers detections to
            create correlated incidents.
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-xl font-semibold">Tactic path</h2>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {graph.nodes.map((node, index) => (
                  <div
                    key={node.id}
                    className="flex items-center gap-3"
                  >
                    <div className="rounded-xl border border-cyan-900 bg-cyan-950/20 p-4">
                      <p className="font-semibold text-cyan-300">
                        {node.label}
                      </p>
                      <p className="mt-1 text-sm text-zinc-400">
                        {node.count} incident(s)
                      </p>
                      <p className="mt-1 text-xs text-purple-300">
                        {node.techniques.join(", ")}
                      </p>
                    </div>

                    {index < graph.nodes.length - 1 && (
                      <span className="text-2xl text-zinc-600">→</span>
                    )}
                  </div>
                ))}
              </div>

              <h3 className="mt-8 font-semibold">Edges</h3>
              <div className="mt-3 space-y-2">
                {graph.edges.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No multi-tactic edge observed yet.
                  </p>
                ) : (
                  graph.edges.map((edge) => (
                    <div
                      key={`${edge.source}-${edge.target}`}
                      className="rounded-lg border border-zinc-800 bg-black p-3 text-sm"
                    >
                      {edge.source} → {edge.target}
                      <span className="ml-2 text-zinc-500">
                        weight {edge.weight}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="text-xl font-semibold">Top incidents</h2>

              <div className="mt-4 space-y-3">
                {graph.incidents.map((incident) => (
                  <article
                    key={incident.id}
                    className="rounded-lg border border-zinc-800 bg-black p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-medium">{incident.title}</h3>
                      <span className="rounded bg-zinc-900 px-2 py-1 text-xs text-red-300">
                        {incident.risk_score}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-zinc-400">
                      {incident.tactics.join(" → ")}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
