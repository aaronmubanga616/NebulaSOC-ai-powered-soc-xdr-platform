"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, AlertTriangle, Bot, Database, Globe, Network, RadioTower, Radar, ScanSearch, Search, Shield, Lock } from "lucide-react";

const items = [
   {
    name: "Dashboard",
    href: "/dashboard",
    icon: Shield,
  },
  {
    name: "Security",
    href: "/security",
    icon: Lock,
  },
  {
    name: "Incidents",
    href: "/incidents",
    icon: AlertTriangle,
  },
  {
    name: "Threat Hunting",
    href: "/hunting",
    icon: Search,
  },
  {
    name: "IOC Explorer",
    href: "/ioc",
    icon: Globe,
  },
  {
    name: "MITRE",
    href: "/mitre",
    icon: Radar,
  },
  {
    name: "AI Analyst",
    href: "/ai-assistant",
    icon: Bot,
  },
  {
    name: "Attack Graph",
    href: "/attack-graph",
    icon: Network,
  },
  {
    name: "Detection Engineering",
    href: "/detection",
    icon: ScanSearch,
  },
  {
    name: "Telemetry Ingestion",
    href: "/ingestion",
    icon: RadioTower,
  },
  {
    name: "Data Storage",
    href: "/storage",
    icon: Database,
  },
  {
    name: "Real-time Ops",
    href: "/realtime",
    icon: Activity,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-72 shrink-0 border-r border-zinc-800 bg-zinc-950/80 lg:block">
      <div className="border-b border-zinc-800 p-6">
        <Link href="/" className="block">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            NebulaSOC
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            AI SOC/XDR Platform
          </p>
        </Link>
      </div>

      <nav className="space-y-2 p-4">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "border border-cyan-900 bg-cyan-950/30 text-cyan-300"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="fixed bottom-6 left-6 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-black text-zinc-300">
        N
      </div>
    </aside>
  );
}

