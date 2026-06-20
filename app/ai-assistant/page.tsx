"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import {
  clearConversation,
  fetchAIHealth,
  fetchConversation,
  sendAIMessage,
} from "@/src/lib/ai-api";
import type {
  AIConversationMessage,
  AIProviderHealth,
} from "@/src/types/ai.ts";

const DEFAULT_SESSION = "soc-analyst-session";

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<AIConversationMessage[]>([]);
  const [health, setHealth] = useState<AIProviderHealth | null>(null);
  const [message, setMessage] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSources, setLastSources] = useState<string[]>([]);
  const [lastConfidence, setLastConfidence] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetchAIHealth(),
      fetchConversation(DEFAULT_SESSION),
    ])
      .then(([providerHealth, history]) => {
        setHealth(providerHealth);
        setMessages(history);
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not connect to the AI service.",
        );
      });
  }, []);

  const activeProvider = useMemo(() => {
    if (health?.ollama.available) {
      return `Ollama · ${health.ollama.model}`;
    }

    if (health?.cloud.available) {
      return `Cloud · ${health.cloud.model}`;
    }

    return "Offline fallback";
  }, [health]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanMessage = message.trim();

    if (!cleanMessage || loading) {
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    setMessages((current) => [
      ...current,
      {
        role: "user",
        content: cleanMessage,
      },
    ]);

    try {
      const response = await sendAIMessage(
        cleanMessage,
        DEFAULT_SESSION,
        includeContext,
      );

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: response.answer,
        },
      ]);
      setLastSources(response.sources);
      setLastConfidence(response.confidence);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "AI request failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    try {
      await clearConversation(DEFAULT_SESSION);
      setMessages([]);
      setLastSources([]);
      setLastConfidence(null);
      setError("");
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not clear the conversation.",
      );
    }
  }

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="flex min-w-0 flex-1 flex-col p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-cyan-400">
              AI Investigation
            </p>
            <h1 className="mt-2 text-3xl font-bold">
              NebulaSOC AI Analyst
            </h1>
            <p className="mt-2 text-zinc-400">
              Hybrid local/cloud analysis with retrieval from stored
              telemetry and detection rules.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              Active provider
            </p>
            <p className="mt-1 text-sm text-green-300">
              {activeProvider}
            </p>
          </div>
        </header>

        {error && (
          <p className="mb-5 rounded-lg border border-red-900 bg-red-950/40 p-4 text-red-300">
            {error}
          </p>
        )}

        <div className="grid min-h-0 flex-1 gap-6 xl:grid-cols-[1fr_320px]">
          <section className="flex min-h-[650px] flex-col rounded-xl border border-zinc-800 bg-zinc-950">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h2 className="font-semibold">Investigation chat</h2>
                <p className="text-sm text-zinc-500">
                  Ask about alerts, hosts, IOCs, ATT&amp;CK, or remediation.
                </p>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:border-red-500 hover:text-red-300"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 && (
                <div className="rounded-lg border border-dashed border-zinc-800 p-6 text-sm text-zinc-500">
                  Try: “Summarize recent PowerShell activity and recommend
                  containment steps.”
                </div>
              )}

              {messages.map((item, index) => (
                <article
                  key={`${item.role}-${index}`}
                  className={`max-w-3xl rounded-xl p-4 ${
                    item.role === "user"
                      ? "ml-auto bg-blue-600 text-white"
                      : "border border-zinc-800 bg-black text-zinc-200"
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm leading-6">
                    {item.content}
                  </p>
                </article>
              ))}

              {loading && (
                <div className="max-w-3xl rounded-xl border border-zinc-800 bg-black p-4 text-sm text-zinc-400">
                  Investigating telemetry…
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="border-t border-zinc-800 p-5"
            >
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Ask NebulaSOC to investigate…"
                className="min-h-28 w-full resize-y rounded-lg border border-zinc-800 bg-black p-4 outline-none focus:border-cyan-600"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-zinc-400">
                  <input
                    type="checkbox"
                    checked={includeContext}
                    onChange={(event) =>
                      setIncludeContext(event.target.checked)
                    }
                  />
                  Retrieve internal telemetry
                </label>

                <button
                  type="submit"
                  disabled={loading || !message.trim()}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-medium hover:bg-blue-500 disabled:opacity-60"
                >
                  {loading ? "Analyzing…" : "Send"}
                </button>
              </div>
            </form>
          </section>

          <aside className="space-y-4">
            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="font-semibold">Provider health</h2>

              <ProviderRow
                label="Ollama"
                enabled={health?.ollama.enabled}
                available={health?.ollama.available}
                detail={health?.ollama.model}
              />
              <ProviderRow
                label="Cloud"
                enabled={health?.cloud.enabled}
                available={health?.cloud.available}
                detail={health?.cloud.model}
              />
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="font-semibold">Last answer</h2>
              <p className="mt-3 text-sm text-zinc-400">
                Confidence:{" "}
                {lastConfidence === null
                  ? "—"
                  : `${Math.round(lastConfidence * 100)}%`}
              </p>
              <p className="mt-2 text-sm text-zinc-400">
                Sources: {lastSources.length}
              </p>

              <div className="mt-3 space-y-2">
                {lastSources.map((source) => (
                  <p
                    key={source}
                    className="break-words rounded bg-black p-2 text-xs text-purple-300"
                  >
                    {source}
                  </p>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <h2 className="font-semibold">Example prompts</h2>
              <div className="mt-3 space-y-2">
                {[
                  "Summarize recent PowerShell activity.",
                  "Which hosts show credential-access behavior?",
                  "Explain the likely attack chain.",
                  "Recommend containment and evidence-preservation steps.",
                ].map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => setMessage(example)}
                    className="w-full rounded-lg border border-zinc-800 bg-black p-3 text-left text-sm text-zinc-300 hover:border-cyan-600"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

function ProviderRow({
  label,
  enabled,
  available,
  detail,
}: {
  label: string;
  enabled?: boolean;
  available?: boolean;
  detail?: string;
}) {
  return (
    <div className="mt-4 border-t border-zinc-800 pt-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">{label}</p>
        <span
          className={`text-xs ${
            available
              ? "text-green-300"
              : enabled
                ? "text-amber-300"
                : "text-zinc-500"
          }`}
        >
          {available ? "Available" : enabled ? "Unavailable" : "Disabled"}
        </span>
      </div>
      {detail && (
        <p className="mt-1 break-words text-xs text-zinc-500">
          {detail}
        </p>
      )}
    </div>
  );
}
