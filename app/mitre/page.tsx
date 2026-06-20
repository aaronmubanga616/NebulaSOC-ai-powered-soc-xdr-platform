"use client";

import { useEffect, useMemo, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchMitreCoverage,
  fetchMitreMatrix,
  fetchMitreTechnique,
} from "@/src/lib/investigation-api";
import type {
  MitreCoverage,
  MitreTactic,
  MitreTechnique,
  SavedHunt,
} from "@/src/types/investigation";

type TechniqueDetail = MitreTechnique & {
  related_hunts?: SavedHunt[];
  recommended_detection_ideas?: string[];
};

export default function MitrePage() {
  const [matrix, setMatrix] = useState<MitreTactic[]>([]);
  const [coverage, setCoverage] = useState<MitreCoverage | null>(null);
  const [selected, setSelected] = useState<TechniqueDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const mappedTechniques = useMemo(
    () => matrix.flatMap((tactic) => tactic.techniques),
    [matrix],
  );

  async function refresh() {
    try {
      setLoading(true);
      setError("");

      const [matrixItems, coverageSummary] = await Promise.all([
        fetchMitreMatrix(),
        fetchMitreCoverage(),
      ]);

      setMatrix(matrixItems);
      setCoverage(coverageSummary);

      const firstTechnique = matrixItems
        .flatMap((tactic) => tactic.techniques)
        .find(Boolean);

      if (firstTechnique && !selected) {
        setSelected(await fetchMitreTechnique(firstTechnique.id));
      }
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load MITRE coverage.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function selectTechnique(technique: MitreTechnique) {
    try {
      setError("");
      setSelected(await fetchMitreTechnique(technique.id));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load technique detail.",
      );
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.28em] text-cyan-400">
              ATT&CK Coverage
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              MITRE ATT&CK Center
            </h1>
            <p className="mt-2 max-w-3xl text-zinc-400">
              Review mapped detections, inspect ATT&CK techniques, and identify
              coverage gaps across your SOC workflow.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-cyan-500 hover:bg-cyan-950/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {error && (
          <p className="mb-6 rounded-xl border border-red-900 bg-red-950/40 p-4 text-red-200">
            {error}
          </p>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Coverage" value={`${coverage?.coverage_percent ?? 0}%`} />
          <Metric label="Covered" value={coverage?.covered ?? 0} />
          <Metric label="Partial" value={coverage?.partial ?? 0} />
          <Metric label="Gaps" value={coverage?.gaps ?? 0} />
        </section>

        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Coverage overview</h2>
              <p className="mt-1 text-sm text-zinc-500">
                {mappedTechniques.length} mapped technique(s) across{" "}
                {matrix.length} ATT&CK tactic columns.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <Legend label="Covered" className="bg-green-950 text-green-300" />
              <Legend label="Partial" className="bg-yellow-950 text-yellow-300" />
              <Legend label="Gap" className="bg-red-950 text-red-300" />
            </div>
          </div>
        </section>

        <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_430px]">
          <section className="min-w-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/80">
            <div className="border-b border-zinc-800 p-5">
              <h2 className="text-xl font-semibold">ATT&CK matrix</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Select a technique card to view related hunts and detection
                ideas.
              </p>
            </div>

            <div className="overflow-x-auto p-5">
              <div className="grid auto-cols-[minmax(190px,max-content)] grid-flow-col gap-4">
                {matrix.map((tactic) => (
                  <TacticColumn
                    key={tactic.name}
                    tactic={tactic}
                    selectedId={selected?.id}
                    onSelect={selectTechnique}
                  />
                ))}
              </div>
            </div>
          </section>

          <TechniquePanel selected={selected} />
        </div>
      </main>
    </div>
  );
}

function TacticColumn({
  tactic,
  selectedId,
  onSelect,
}: {
  tactic: MitreTactic;
  selectedId?: string;
  onSelect: (technique: MitreTechnique) => void;
}) {
  return (
    <div className="w-[190px] min-w-[190px] rounded-xl border border-zinc-800 bg-black/70 p-4">
      <h3 className="flex min-h-14 items-center rounded-lg bg-zinc-900/70 px-3 text-center text-[12px] font-semibold uppercase leading-5 tracking-wide text-cyan-300">
        <span className="w-full break-words">{tactic.name}</span>
      </h3>

      <div className="mt-3 space-y-2">
        {tactic.techniques.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 p-3 text-center text-[11px] leading-4 text-zinc-600">
            No coverage yet
          </div>
        ) : (
          tactic.techniques.map((technique) => (
            <TechniqueCard
              key={technique.id}
              technique={technique}
              active={selectedId === technique.id}
              onClick={() => onSelect(technique)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TechniqueCard({
  technique,
  active,
  onClick,
}: {
  technique: MitreTechnique;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${technique.id} â€” ${technique.name}`}
      className={`w-full rounded-lg border p-4 text-left transition ${
        active
          ? "border-cyan-500 bg-cyan-950/30 shadow-[0_0_0_1px_rgba(34,211,238,0.25)]"
          : "border-zinc-800 bg-zinc-950/80 hover:border-cyan-700 hover:bg-cyan-950/10"
      }`}
    >
      <div className="text-xs font-bold text-white">{technique.id}</div>
      <div className="mt-1 whitespace-normal break-words text-[12px] leading-5 text-zinc-400">
        {technique.name}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-md px-2 py-1 text-[10px] font-semibold uppercase ${coverageClass(
            technique.coverage,
          )}`}
        >
          {technique.coverage}
        </span>
        <span className="text-[10px] text-zinc-600">
          {technique.detections} rules
        </span>
      </div>
    </button>
  );
}

function TechniquePanel({
  selected,
}: {
  selected: TechniqueDetail | null;
}) {
  if (!selected) {
    return (
      <aside className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5">
        <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-500">
          Select a technique from the ATT&CK matrix to inspect coverage.
        </p>
      </aside>
    );
  }

  return (
    <aside className="rounded-2xl border border-zinc-800 bg-zinc-950/80">
      <div className="border-b border-zinc-800 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-purple-300">{selected.id}</p>
            <h2 className="mt-1 break-words text-2xl font-semibold leading-tight">
              {selected.name}
            </h2>
          </div>
          <span
            className={`shrink-0 rounded-md px-2 py-1 text-xs font-semibold uppercase ${coverageClass(
              selected.coverage,
            )}`}
          >
            {selected.coverage}
          </span>
        </div>

        <p className="mt-4 text-sm leading-6 text-zinc-400">
          {selected.description}
        </p>
      </div>

      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Detections" value={selected.detections} compact />
          <Metric label="Incidents" value={selected.incidents} compact />
        </div>

        <section>
          <h3 className="font-semibold">Related hunts</h3>
          <div className="mt-3 space-y-2">
            {selected.related_hunts?.length ? (
              selected.related_hunts.map((hunt) => (
                <article
                  key={hunt.id}
                  className="rounded-xl border border-zinc-800 bg-black p-4"
                >
                  <h4 className="font-medium">{hunt.name}</h4>
                  <p className="mt-2 text-sm leading-5 text-zinc-500">
                    {hunt.description}
                  </p>
                  <code className="mt-3 block rounded-lg bg-zinc-950 p-3 text-xs text-zinc-400">
                    {hunt.query}
                  </code>
                </article>
              ))
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
                No saved hunts mapped yet.
              </p>
            )}
          </div>
        </section>

        <section>
          <h3 className="font-semibold">Detection ideas</h3>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-zinc-300">
            {selected.recommended_detection_ideas?.map((idea) => (
              <li key={idea}>â€¢ {idea}</li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
}

function Metric({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string | number;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-zinc-800 bg-zinc-950 ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <p className="text-sm text-zinc-400">{label}</p>
      <p className={`mt-2 font-bold ${compact ? "text-2xl" : "text-3xl"}`}>
        {value}
      </p>
    </div>
  );
}

function Legend({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span className={`rounded-md px-2 py-1 font-semibold uppercase ${className}`}>
      {label}
    </span>
  );
}

function coverageClass(coverage: string) {
  if (coverage === "covered") {
    return "bg-green-950 text-green-300";
  }

  if (coverage === "partial") {
    return "bg-yellow-950 text-yellow-300";
  }

  return "bg-red-950 text-red-300";
}

