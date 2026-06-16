"use client";

import { useEffect } from "react";
import Sidebar from "@/src/components/layout/sidebar";
import MetricCard from "@/src/components/dashboard/metric-card";
import AlertTable from "@/src/components/dashboard/alert-table";
import { useAlertStore } from "@/src/store/alert-store";
import { AlertTriangle, Activity, ShieldCheck, Zap } from "lucide-react";

const sampleAlerts = [
  { title: "Encoded PowerShell Detected", source: "Sysmon", severity: "critical", mitreTechnique: "T1059.001" },
  { title: "LSASS Memory Access", source: "Windows Event Logs", severity: "critical", mitreTechnique: "T1003.001" },
  { title: "Suspicious CloudTrail API Calls", source: "CloudTrail", severity: "high", mitreTechnique: "T1078" },
  { title: "C2 Beacon Pattern", source: "Suricata", severity: "high", mitreTechnique: "T1071.001" },
] as const;

export default function DashboardPage() {
  const addAlert = useAlertStore((state) => state.addAlert);

  useEffect(() => {
    const interval = setInterval(() => {
      const pick = sampleAlerts[Math.floor(Math.random() * sampleAlerts.length)];

      addAlert({
        id: crypto.randomUUID(),
        title: pick.title,
        source: pick.source,
        severity: pick.severity,
        mitreTechnique: pick.mitreTechnique,
        createdAt: new Date().toISOString(),
        status: Math.random() > 0.5 ? "open" : "investigating",
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [addAlert]);

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />

      <main className="flex-1 p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Security Operations Center</h1>
            <p className="mt-1 text-zinc-500">Live telemetry, detections, incidents, and AI-assisted investigation.</p>
          </div>
          <div className="rounded-full border border-green-800 bg-green-950 px-4 py-2 text-sm text-green-400">
            Ingesting telemetry
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Events / Second" value="25,992" />
          <MetricCard title="Critical Alerts" value="14" />
          <MetricCard title="Active Incidents" value="7" />
          <MetricCard title="Blocked Threats" value="4,210" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <Activity className="mb-3 text-cyan-400" />
            <p className="text-sm text-zinc-400">Telemetry Sources</p>
            <p className="mt-2 text-2xl font-bold">8</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <AlertTriangle className="mb-3 text-orange-400" />
            <p className="text-sm text-zinc-400">Detection Rules</p>
            <p className="mt-2 text-2xl font-bold">247</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <ShieldCheck className="mb-3 text-green-400" />
            <p className="text-sm text-zinc-400">Auto Resolved</p>
            <p className="mt-2 text-2xl font-bold">83%</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <Zap className="mb-3 text-purple-400" />
            <p className="text-sm text-zinc-400">AI Confidence</p>
            <p className="mt-2 text-2xl font-bold">91%</p>
          </div>
        </div>

        <AlertTable />
      </main>
    </div>
  );
}
