"use client";

import { FormEvent, useEffect, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  fetchStorageHealth,
  searchStorage,
} from "@/src/lib/storage-api";
import type {
  StorageBackendStatus,
  StorageHealth,
  StorageSearchResult,
} from "@/src/types/storage";

export default function StoragePage() {
  const [health, setHealth] = useState<StorageHealth | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StorageSearchResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function refreshHealth() {
    try {
      setHealth(await fetchStorageHealth());
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not load storage health.",
      );
    }
  }

  useEffect(() => {
    refreshHealth();
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      setResults(await searchStorage(query, 50));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Search failed.",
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
          Storage Layer
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Security Data Fabric
        </h1>
        <p className="mt-2 max-w-3xl text-zinc-400">
          Monitor PostgreSQL, Redis, OpenSearch, Qdrant, and the local
          development fallback used by NebulaSOC.
        </p>

        {error && (
          <p className="mt-6 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <BackendCard
            name="Local"
            status={
              health
                ? {
                    enabled: health.local.enabled,
                    healthy: health.local.healthy,
                  }
                : undefined
            }
            detail={
              health ? `${health.local.vectors} vectors` : undefined
            }
          />
          <BackendCard name="PostgreSQL" status={health?.postgres} />
          <BackendCard name="Redis" status={health?.redis} />
          <BackendCard
            name="OpenSearch"
            status={health?.opensearch}
            detail={health?.opensearch.status}
          />
          <BackendCard
            name="Qdrant"
            status={health?.qdrant}
            detail={
              health?.qdrant.points_count !== undefined
                ? `${health.qdrant.points_count} points`
                : undefined
            }
          />
        </section>

        <section className="mt-8 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Event Search</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Uses OpenSearch when enabled and the local store otherwise.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshHealth}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-cyan-500"
            >
              Refresh health
            </button>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Search "powershell", host, source IP, MITRE data…'
              className="min-w-0 flex-1 rounded-lg border border-zinc-800 bg-black px-4 py-3 outline-none focus:border-cyan-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-6 py-3 font-medium hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </form>

          {results && (
            <div className="mt-6">
              <p className="text-sm text-zinc-400">
                {results.total} result(s)
              </p>

              <div className="mt-4 space-y-3">
                {results.items.map((item, index) => {
                  const meta = item.event ?? {};
                  const host =
                    item.host?.name ??
                    item.source?.ip ??
                    "unknown";

                  return (
                    <article
                      key={`${item.id ?? "event"}-${index}`}
                      className="rounded-lg border border-zinc-800 bg-black p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">
                          {String(meta.action ?? meta.dataset ?? "event")}
                        </p>
                        <span className="rounded bg-zinc-900 px-2 py-1 text-xs text-cyan-300">
                          {String(meta.module ?? "unknown")}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-zinc-400">
                        Host/source: {String(host)}
                      </p>

                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm text-purple-300">
                          View normalized document
                        </summary>
                        <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-zinc-950 p-4 text-xs text-zinc-300">
                          {JSON.stringify(item, null, 2)}
                        </pre>
                      </details>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function BackendCard({
  name,
  status,
  detail,
}: {
  name: string;
  status?: StorageBackendStatus;
  detail?: string;
}) {
  const enabled = status?.enabled ?? false;
  const healthy = status?.healthy ?? false;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="font-medium">{name}</p>
      <p
        className={`mt-3 text-sm ${
          healthy
            ? "text-green-300"
            : enabled
              ? "text-red-300"
              : "text-zinc-500"
        }`}
      >
        {healthy ? "Healthy" : enabled ? "Unavailable" : "Disabled"}
      </p>
      {detail && (
        <p className="mt-2 text-xs text-zinc-500">{detail}</p>
      )}
      {status?.error && (
        <p className="mt-2 break-words text-xs text-red-400">
          {status.error}
        </p>
      )}
    </div>
  );
}
