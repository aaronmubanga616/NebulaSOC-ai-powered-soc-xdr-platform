"use client";

import { useAlertStore } from "@/src/store/alert-store";

const severityStyles: Record<string, string> = {
  critical: "text-red-400",
  high: "text-orange-400",
  medium: "text-cyan-400",
  low: "text-zinc-400",
};

export default function AlertTable() {
  const alerts = useAlertStore((state) => state.alerts);

  return (
    <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-950 p-6">
      <h2 className="mb-6 text-xl font-semibold">Live Security Alerts</h2>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="border-b border-zinc-800 text-left text-sm text-zinc-400">
              <th className="pb-3">Alert</th>
              <th>Source</th>
              <th>Severity</th>
              <th>MITRE</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>

          <tbody>
            {alerts.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-zinc-500">
                  Waiting for live telemetry...
                </td>
              </tr>
            ) : (
              alerts.map((alert) => (
                <tr key={alert.id} className="border-b border-zinc-900 text-sm">
                  <td className="py-4 font-medium">{alert.title}</td>
                  <td>{alert.source}</td>
                  <td className={severityStyles[alert.severity]}>{alert.severity}</td>
                  <td>{alert.mitreTechnique}</td>
                  <td>{alert.status}</td>
                  <td className="text-zinc-500">{new Date(alert.createdAt).toLocaleTimeString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
