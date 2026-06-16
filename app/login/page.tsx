"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Lock, Mail } from "lucide-react";
import { useAuthStore } from "@/src/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    const success = await login(email, password);

    if (success) {
      router.push("/dashboard");
    } else {
      setError("Enter an email and password to continue.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
        <div className="mb-8 flex flex-col items-center">
          <Shield size={52} />
          <h1 className="mt-4 text-3xl font-bold">NebulaSOC</h1>
          <p className="text-zinc-400">AI Security Operations Platform</p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center rounded-lg bg-zinc-900 px-3">
            <Mail className="mr-2 text-zinc-400" size={18} />
            <input className="w-full bg-transparent p-3 outline-none" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="flex items-center rounded-lg bg-zinc-900 px-3">
            <Lock className="mr-2 text-zinc-400" size={18} />
            <input type="password" className="w-full bg-transparent p-3 outline-none" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button onClick={handleLogin} className="w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-500">
            Sign In
          </button>
        </div>
      </div>
    </main>
  );
}
