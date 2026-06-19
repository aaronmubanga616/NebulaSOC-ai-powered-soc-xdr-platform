"use client";

import Link from "next/link";
import { Shield, Radar, AlertTriangle, RadioTower, Bot, Search, ScanSearch, Database, Globe, Network } from "lucide-react";

const items = [
  { name: "Dashboard", href: "/dashboard", icon: Shield },
  { name: "Incidents", href: "/incidents", icon: AlertTriangle },
  { name: "Threat Hunting", href: "/hunting", icon: Search },
  { name: "IOC Explorer", href: "/ioc", icon: Globe },
  { name: "MITRE", href: "/mitre", icon: Radar },
  { name: "AI Analyst", href: "/ai-assistant", icon: Bot },
  { name: "Attack Graph", href: "/graph", icon: Network },
  { name: "Detection Engineering", href: "/detection", icon: ScanSearch },
  { name: "Telemetry Ingestion", href: "/ingestion", icon: RadioTower },
  { name: "Data Storage", href: "/storage", icon: Database },
];

export default function Sidebar() {
  return (
    <aside className="flex h-screen w-72 flex-col border-r border-zinc-800 bg-zinc-950 text-white">
      <div className="border-b border-zinc-800 p-6">
        <h1 className="text-2xl font-bold">NebulaSOC</h1>
        <p className="mt-1 text-sm text-zinc-500">AI SOC/XDR Platform</p>
      </div>

      <nav className="flex flex-col gap-2 p-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.name} href={item.href} className="flex items-center gap-3 rounded-lg p-3 text-zinc-300 hover:bg-zinc-900 hover:text-white">
              <Icon size={18} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

