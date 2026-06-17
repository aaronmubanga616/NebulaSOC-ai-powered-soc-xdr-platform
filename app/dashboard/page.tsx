"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, ShieldCheck, Zap } from "lucide-react";
import Sidebar from "@/src/components/layout/sidebar";
import MetricCard from "@/src/components/dashboard/metric-card";
import AlertTable from "@/src/components/dashboard/alert-table";
import { fetchMetrics } from "@/src/lib/api";
import { useLiveAlerts } from "@/src/hooks/use-live-alerts";
import type { DashboardMetrics } from "@/src/types/alert";

const fallbackMetrics: DashboardMetrics = {
  eventsPerSecond: 0,
  criticalAlerts: 0,
  activeIncidents: 0,
  blockedThreats: 0,
  telemetrySources: 0,
  detectionRules: 0,
  autoResolvedPercent: 0,
  aiConfidencePercent: 0,
  timestamp: "",
};

export default function DashboardPage() {
  useLiveAlerts();
  const [metrics, setMetrics] = useState(fallbackMetrics);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setMetrics(await fetchMetrics());
        setConnected(true);
      } catch (error) {
        console.error(error);
        setConnected(false);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Security Operations Center</h1>
            <p className="mt-1 text-zinc-500">Live telemetry, detections, incidents, and AI-assisted investigation.</p>
          </div>
          <div className={`rounded-full border px-4 py-2 text-sm ${connected ? "border-green-800 bg-green-950 text-green-400" : "border-red-900 bg-red-950 text-red-400"}`}>
            {connected ? "Backend connected" : "Backend offline"}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Events / Second" value={metrics.eventsPerSecond.toLocaleString()} />
          <MetricCard title="Critical Alerts" value={String(metrics.criticalAlerts)} />
          <MetricCard title="Active Incidents" value={String(metrics.activeIncidents)} />
          <MetricCard title="Blocked Threats" value={metrics.blockedThreats.toLocaleString()} />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-4">
          <StatusCard icon={<Activity className="text-cyan-400" />} label="Telemetry Sources" value={metrics.telemetrySources} />
          <StatusCard icon={<AlertTriangle className="text-orange-400" />} label="Detection Rules" value={metrics.detectionRules} />
          <StatusCard icon={<ShieldCheck className="text-green-400" />} label="Auto Resolved" value={`${metrics.autoResolvedPercent}%`} />
          <StatusCard icon={<Zap className="text-purple-400" />} label="AI Confidence" value={`${metrics.aiConfidencePercent}%`} />
        </div>

        <AlertTable />
      </main>
    </div>
  );
}

function StatusCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <div className="mb-3">{icon}</div>
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}
