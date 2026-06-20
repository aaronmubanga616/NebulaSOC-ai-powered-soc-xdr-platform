"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Crosshair,
  Database,
  Globe,
  Lock,
  Menu,
  Network,
  RadioTower,
  ScanSearch,
  Search,
  Settings,
  Shield,
  X,
} from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: Shield,
  },
  {
    label: "Security",
    href: "/security",
    icon: Lock,
  },
  {
    label: "Incidents",
    href: "/incidents",
    icon: AlertTriangle,
  },
  {
    label: "Threat Hunting",
    href: "/hunting",
    icon: Search,
  },
  {
    label: "IOC Explorer",
    href: "/ioc",
    icon: Globe,
  },
  {
    label: "MITRE",
    href: "/mitre",
    icon: Crosshair,
  },
  {
    label: "AI Analyst",
    href: "/ai-assistant",
    icon: Bot,
  },
  {
    label: "Attack Graph",
    href: "/attack-graph",
    icon: Network,
  },
  {
    label: "Detection Engineering",
    href: "/detection",
    icon: ScanSearch,
  },
  {
    label: "Telemetry Ingestion",
    href: "/ingestion",
    icon: RadioTower,
  },
  {
    label: "Data Storage",
    href: "/storage",
    icon: Database,
  },
  {
    label: "Real-time Ops",
    href: "/realtime",
    icon: Activity,
  },
  {
  label: "Operations",
  href: "/ops",
  icon: Settings,
  },
];

function isActive(pathname: string, href: string) {
  if (pathname === href) {
    return true;
  }

  return pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  active,
  compact = false,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  compact?: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={`group flex items-center gap-3 rounded-xl border text-sm font-medium transition ${
        compact
          ? "min-w-max flex-col gap-1 px-3 py-2 text-[11px]"
          : "px-4 py-3"
      } ${
        active
          ? "border-cyan-700 bg-cyan-950/35 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.12)]"
          : "border-transparent text-zinc-300 hover:border-zinc-800 hover:bg-zinc-950 hover:text-white"
      }`}
    >
      <Icon
        className={`${compact ? "h-5 w-5" : "h-5 w-5"} ${
          active ? "text-cyan-300" : "text-zinc-300 group-hover:text-cyan-300"
        }`}
      />
      <span className={compact ? "whitespace-nowrap" : ""}>{item.label}</span>
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <style jsx global>{`
        @media (max-width: 767px) {
          body {
            overflow-x: hidden;
          }

          main {
            padding-top: 5.25rem !important;
            padding-bottom: 7.25rem !important;
            padding-left: 1rem !important;
            padding-right: 1rem !important;
          }
        }
      `}</style>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-zinc-800 bg-black/95 text-white backdrop-blur md:flex">
        <div className="shrink-0 border-b border-zinc-800 px-5 py-6">
          <Link href="/dashboard" className="block">
            <h1 className="text-2xl font-bold tracking-tight">NebulaSOC</h1>
            <p className="mt-1 text-sm text-zinc-400">AI SOC/XDR Platform</p>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(pathname, item.href)}
            />
          ))}
        </nav>

        <div className="shrink-0 border-t border-zinc-900 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-full border border-zinc-800 bg-black text-sm font-semibold">
              N
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">NebulaSOC</p>
              <p className="text-xs text-zinc-500">Production console</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="hidden w-72 shrink-0 md:block" />

      <header className="fixed inset-x-0 top-0 z-50 border-b border-zinc-800 bg-black/95 px-4 py-3 text-white backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/dashboard">
            <h1 className="text-lg font-bold leading-tight">NebulaSOC</h1>
            <p className="text-xs text-zinc-500">AI SOC/XDR Platform</p>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-xl border border-zinc-800 p-2 text-zinc-200"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm md:hidden">
          <aside className="h-full w-[86vw] max-w-sm border-r border-zinc-800 bg-black p-4 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-xl font-bold">NebulaSOC</h2>
                <p className="text-sm text-zinc-500">Navigation</p>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-zinc-800 p-2"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 max-h-[calc(100vh-120px)] space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(pathname, item.href)}
                  onClick={() => setMobileOpen(false)}
                />
              ))}
            </nav>
          </aside>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-800 bg-black/95 px-3 py-2 text-white backdrop-blur md:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(pathname, item.href)}
              compact
            />
          ))}
        </div>
      </nav>
    </>
  );
}
