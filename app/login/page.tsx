"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Shield } from "lucide-react";
import { useAuthStore } from "@/src/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const error = useAuthStore((state) => state.error);
  const [email, setEmail] = useState("analyst@nebulasoc.com");
  const [password, setPassword] = useState("Nebula123!");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const success = await login(email.trim(), password);
      if (success) {
        router.replace("/dashboard");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl"
      >
        <div className="mb-8 flex flex-col items-center">
          <Shield size={52} className="text-cyan-400" />
          <h1 className="mt-4 text-3xl font-bold">NebulaSOC</h1>
          <p className="text-zinc-400">AI Security Operations Platform</p>
        </div>

        <label className="mb-2 block text-sm text-zinc-400" htmlFor="email">
          Email
        </label>
        <div className="mb-4 flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3">
          <Mail className="mr-2 text-zinc-500" size={18} />
          <input
            id="email"
            type="email"
            autoComplete="username"
            className="w-full bg-transparent p-3 outline-none"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        <label
          className="mb-2 block text-sm text-zinc-400"
          htmlFor="password"
        >
          Password
        </label>
        <div className="mb-4 flex items-center rounded-lg border border-zinc-800 bg-zinc-900 px-3">
          <Lock className="mr-2 text-zinc-500" size={18} />
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="w-full bg-transparent p-3 outline-none"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
            required
          />
        </div>

        {error && (
          <p className="mb-4 rounded-lg border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <p className="mt-4 text-center text-xs text-zinc-500">
          Demo credentials are pre-filled.
        </p>
      </form>
    </main>
  );
}
