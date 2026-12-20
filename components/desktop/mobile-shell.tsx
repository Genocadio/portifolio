"use client";

import type React from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  FileText,
  Home,
  Mail,
  Phone,
  Signal,
  Wifi,
  X,
  type LucideIcon,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import type { DesktopWindowState, LauncherId } from "@/components/desktop/window";
import { RuntimeMonitor } from "@/components/desktop/runtime-monitor";
import { ToolsFolder } from "@/components/desktop/tools-folder";
import { ClockTime } from "@/components/desktop/clock";

export type MobileLauncher = {
  id: LauncherId;
  label: string;
  icon: LucideIcon;
  gradient: string;
};

interface MobileShellProps {
  data: PortfolioData;
  avatarSrc: string;
  apps: MobileLauncher[];
  activeWindow: DesktopWindowState | null;
  onOpenLauncher: (id: LauncherId) => void;
  onOpenTool: (tool: string) => void;
  onOpenCv: () => void;
  onOpenContact: () => void;
  onOpenMail: () => void;
  onCloseWindow: () => void;
  renderWindow: (win: DesktopWindowState) => React.ReactNode;
}

type NetState = {
  online: boolean;
  type: string;
  downlink: string;
  rtt: string;
  requests: number;
};

function readNetwork(): NetState {
  const connection = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; downlink?: number; rtt?: number; type?: string };
    }
  ).connection;
  return {
    online: navigator.onLine,
    type: connection?.type
      ? connection.type
      : connection?.effectiveType
        ? connection.effectiveType
        : "unknown",
    downlink:
      typeof connection?.downlink === "number" ? `${connection.downlink} Mbps` : "n/a",
    rtt: typeof connection?.rtt === "number" ? `${connection.rtt} ms` : "n/a",
    requests: performance.getEntriesByType("resource").length,
  };
}

// Network details live in their own component, so the 3-second refresh only
// re-renders this small widget and not the whole home screen or an open app.
function NetworkWidget({ monitorOpen, onToggle }: { monitorOpen: boolean; onToggle: () => void }) {
  const [net, setNet] = useState<NetState>({
    online: true,
    type: "unknown",
    downlink: "n/a",
    rtt: "n/a",
    requests: 0,
  });

  useEffect(() => {
    const update = () => {
      if (document.visibilityState === "hidden") return;
      const next = readNetwork();
      setNet((previous) =>
        previous.online === next.online &&
        previous.type === next.type &&
        previous.downlink === next.downlink &&
        previous.rtt === next.rtt &&
        previous.requests === next.requests
          ? previous
          : next,
      );
    };
    update();
    const connection = (
      navigator as Navigator & { connection?: EventTarget }
    ).connection;
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    connection?.addEventListener?.("change", update);
    document.addEventListener("visibilitychange", update);
    const timer = window.setInterval(update, 3000);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      connection?.removeEventListener?.("change", update);
      document.removeEventListener("visibilitychange", update);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <button
      aria-expanded={monitorOpen}
      aria-label="Network monitor"
      className="flex flex-col rounded-3xl border border-white/20 bg-white/10 p-4 text-left shadow-xl backdrop-blur-xl transition-colors active:bg-white/20 dark:border-white/10 dark:bg-white/5"
      onClick={onToggle}
      type="button"
    >
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          Network
        </p>
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            net.online ? "bg-emerald-500" : "bg-red-500"
          }`}
        />
      </div>
      <p className="mt-1 font-mono text-2xl font-semibold leading-none tracking-tight">
        {net.online ? "Online" : "Offline"}
      </p>
      <div className="mt-2 space-y-0.5 text-[10px] text-muted-foreground">
        <p className="flex items-center justify-between gap-2">
          <span>Type</span>
          <span className="truncate font-mono">{net.type}</span>
        </p>
        <p className="flex items-center justify-between gap-2">
          <span>Down</span>
          <span className="truncate font-mono">{net.downlink}</span>
        </p>
        <p className="flex items-center justify-between gap-2">
          <span>RTT</span>
          <span className="truncate font-mono">{net.rtt}</span>
        </p>
        <p className="flex items-center justify-between gap-2">
          <span>Requests</span>
          <span className="truncate font-mono">{net.requests}</span>
        </p>
      </div>
      <p className="mt-auto pt-2 text-[9px] text-muted-foreground">
        {monitorOpen ? "Tap to hide monitor" : "Tap for resource monitor"}
      </p>
    </button>
  );
}

export function MobileShell({
  data,
  avatarSrc,
  apps,
  activeWindow,
  onOpenLauncher,
  onOpenTool,
  onOpenCv,
  onOpenContact,
  onOpenMail,
  onCloseWindow,
  renderWindow,
}: MobileShellProps) {
  const [monitorOpen, setMonitorOpen] = useState(false);
  const [meOpen, setMeOpen] = useState(false);

  const dockIds: LauncherId[] = ["terminal", "browser", "explorer", "pdf"];
  const dockApps = dockIds
    .map((id) => apps.find((app) => app.id === id))
    .filter((app): app is MobileLauncher => Boolean(app));
  const gridApps = apps.filter(
    (app) => !dockIds.includes(app.id) && app.id !== "taskmanager",
  );
  const aboutText = data.profile.about || data.profile.description || "";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-muted text-foreground">
      {/* Wallpaper */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {avatarSrc ? (
          <Image
            alt={data.profile.avatar.alt || `${data.profile.name} photo`}
            className="object-cover object-center opacity-85"
            fill
            priority
            sizes="100vw"
            src={avatarSrc}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-background to-muted" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/50 to-background/85" />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
      </div>

      {/* Home screen */}
      <div className="relative z-10 flex h-full flex-col">
        {/* Status bar */}
        <div className="flex items-center justify-between px-5 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))] text-xs font-medium">
          <ClockTime className="font-mono text-sm font-semibold" />
          <div className="flex items-center gap-1.5 text-foreground/80">
            <Signal aria-hidden="true" className="h-3.5 w-3.5" />
            <Wifi aria-hidden="true" className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Scrollable home content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pb-28 pt-2">
          {/* Network + profile widgets on one row */}
          <div className="grid grid-cols-2 gap-3">
            <NetworkWidget
              monitorOpen={monitorOpen}
              onToggle={() => setMonitorOpen((value) => !value)}
            />

            <section className="flex flex-col rounded-3xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
              <button
                aria-expanded={meOpen}
                className="flex min-w-0 items-center gap-2 text-left"
                onClick={() => setMeOpen((value) => !value)}
                type="button"
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
                  {avatarSrc ? (
                    <Image alt="" className="object-cover" fill sizes="40px" src={avatarSrc} />
                  ) : null}
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold leading-tight">
                    {data.profile.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {data.profile.title || data.profile.location}
                  </p>
                </div>
              </button>
              {data.profile.facts.availability && (
                <p className="mt-2 flex items-center gap-1.5 truncate text-[10px] text-muted-foreground">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="truncate">{data.profile.facts.availability}</span>
                </p>
              )}
              {meOpen && (
                <div className="mt-2 space-y-2">
                  <p className="line-clamp-4 text-[10px] leading-snug text-muted-foreground">
                    {aboutText}
                  </p>
                  <button
                    className="w-full rounded-lg border bg-background/50 px-2 py-1.5 text-[10px] font-medium transition-colors active:bg-muted"
                    onClick={() => onOpenLauncher("pdf")}
                    type="button"
                  >
                    View my CV
                  </button>
                </div>
              )}
              <div className="mt-auto flex items-center gap-2 pt-3">
                <button
                  aria-label="Mail me"
                  className="grid h-9 w-9 place-items-center rounded-full border bg-background/50 text-primary transition-colors active:bg-muted"
                  onClick={onOpenMail}
                  title="Mail me"
                  type="button"
                >
                  <Mail aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  aria-label="Call me"
                  className="grid h-9 w-9 place-items-center rounded-full border bg-background/50 text-emerald-600 transition-colors active:bg-muted"
                  onClick={onOpenContact}
                  title="Call me"
                  type="button"
                >
                  <Phone aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </section>
          </div>

          {/* Expanded resource monitor */}
          {monitorOpen && <RuntimeMonitor />}

          {/* Tools folder + CV web shortcut */}
          <section className="space-y-2">
            <p className="px-1 text-xs font-semibold text-muted-foreground">Tools</p>
            <div className="flex items-stretch gap-3">
              <ToolsFolder onOpenTool={onOpenTool} />
              <button
                aria-label="Open my CV webpage"
                className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 p-4 text-center shadow-2xl backdrop-blur-xl transition-colors active:bg-white/20 dark:border-white/10 dark:bg-white/5"
                onClick={onOpenCv}
                type="button"
              >
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-700 text-white shadow-lg">
                  <FileText aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="text-xs font-semibold">My CV</span>
                <span className="text-[10px] text-muted-foreground">Open web CV</span>
              </button>
            </div>
          </section>

          {/* App grid (non-dock apps only) */}
          {gridApps.length > 0 && (
            <section className="grid grid-cols-4 gap-x-3 gap-y-5 px-1 pt-1">
              {gridApps.map((launcher) => (
                <button
                  aria-label={`Open ${launcher.label}`}
                  className="flex flex-col items-center gap-1.5 text-center outline-none transition-transform duration-100 active:scale-90"
                  key={launcher.id}
                  onClick={() => onOpenLauncher(launcher.id)}
                  type="button"
                >
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_rgba(0,0,0,0.28)] ${launcher.gradient}`}
                  >
                    <launcher.icon aria-hidden="true" className="h-6 w-6 drop-shadow-sm" />
                  </span>
                  <span className="line-clamp-1 text-[10px] font-medium text-white/90 drop-shadow">
                    {launcher.label}
                  </span>
                </button>
              ))}
            </section>
          )}
        </div>

        {/* Dock */}
        <nav
          aria-label="Mobile dock"
          className="absolute inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 rounded-3xl border border-white/25 bg-background/30 px-3 py-3 shadow-2xl backdrop-blur-2xl"
        >
          <div className="flex items-center justify-around">
            {dockApps.map((app) => (
              <button
                aria-label={`Open ${app.label}`}
                className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_10px_rgba(0,0,0,0.28)] transition-transform duration-100 active:scale-90 ${app.gradient}`}
                key={app.id}
                onClick={() => onOpenLauncher(app.id)}
                type="button"
              >
                <app.icon aria-hidden="true" className="h-5 w-5 drop-shadow-sm" />
              </button>
            ))}
          </div>
        </nav>
      </div>

      {/* Open app: full-screen sheet */}
      {activeWindow && (
        <section
          aria-label={`${activeWindow.title} app`}
          className="sheet-in absolute inset-0 z-30 flex flex-col overflow-hidden bg-background"
          key={activeWindow.id}
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background pt-[env(safe-area-inset-top)]">
            {renderWindow(activeWindow)}
          </div>
          {activeWindow.kind !== "browser" && (
            <div className="shrink-0 border-t border-white/50 bg-white/65 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/60">
              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                <button
                  aria-label="Back to home"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={onCloseWindow}
                  title="Home"
                  type="button"
                >
                  <Home aria-hidden="true" className="h-4 w-4" />
                </button>
                <span className="min-w-0 flex-1 truncate text-center text-xs font-semibold text-foreground/80">
                  {activeWindow.kind === "explorer" ? "" : activeWindow.title}
                </span>
                <button
                  aria-label="Close app"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  onClick={onCloseWindow}
                  title="Close"
                  type="button"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}