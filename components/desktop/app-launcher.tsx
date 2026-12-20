"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Folder, Search, X } from "lucide-react";
import { AppIcon, type AppIconName } from "@/components/desktop/icons";
import type { LauncherId } from "@/components/desktop/window";

export type LauncherEntry = {
  id: LauncherId;
  label: string;
  icon: AppIconName;
};

const TOOLS: { id: string; label: string; icon: AppIconName }[] = [
  { id: "whois", label: "whois", icon: "whois" },
  { id: "traceroute", label: "traceroute", icon: "traceroute" },
  { id: "ping", label: "ping", icon: "ping" },
  { id: "nslookup", label: "nslookup", icon: "nslookup" },
];

interface AppLauncherProps {
  open: boolean;
  apps: LauncherEntry[];
  onClose: () => void;
  onOpenLauncher: (id: LauncherId) => void;
  onOpenTool: (tool: string) => void;
}

export function AppLauncher({
  open,
  apps,
  onClose,
  onOpenLauncher,
  onOpenTool,
}: AppLauncherProps) {
  const [query, setQuery] = useState("");
  const [folderOpen, setFolderOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setFolderOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (folderOpen) setFolderOpen(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, folderOpen, onClose]);

  const needle = query.trim().toLowerCase();
  const shownApps = useMemo(
    () => apps.filter((app) => app.label.toLowerCase().includes(needle)),
    [apps, needle],
  );
  const shownTools = useMemo(
    () => TOOLS.filter((tool) => tool.label.toLowerCase().includes(needle)),
    [needle],
  );

  if (!open) return null;

  const showApps = shownApps.length > 0;
  const showToolsFolder =
    !folderOpen && (needle.length === 0 || "tools".includes(needle));

  return (
    <div data-desktop-ui>
      <button
        aria-label="Close launcher"
        className="fixed inset-0 z-[954] cursor-default"
        onClick={onClose}
        type="button"
      />
      <div
        aria-label="App launcher"
        aria-modal="true"
        className="window-in fixed bottom-24 left-1/2 z-[955] flex max-h-[min(70dvh,560px)] w-[min(680px,calc(100vw-1rem))] -translate-x-1/2 flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900/80 p-4 text-white shadow-2xl backdrop-blur-2xl dark:bg-slate-900/85"
        role="dialog"
      >
        <div className="flex items-center gap-2 pb-3">
          {folderOpen && (
            <button
              aria-label="Back to all apps"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20"
              onClick={() => {
                setFolderOpen(false);
                setQuery("");
              }}
              type="button"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2">
            {folderOpen ? (
              <Folder aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-white/60" />
            )}
            <span className="sr-only">{folderOpen ? "Tools" : "Search"}</span>
            <input
              aria-label={folderOpen ? "Search tools" : "Search apps and tools"}
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/50"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={folderOpen ? "Search tools" : "Search apps and folders"}
              type="text"
              value={query}
            />
          </div>
          <button
            aria-label="Close launcher"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
          {folderOpen ? (
            <>
              <p className="px-1 pb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
                Tools folder
              </p>
              <div className="grid grid-cols-4 gap-x-3 gap-y-5">
                {shownTools.map((tool) => (
                  <button
                    aria-label={`Open ${tool.label}`}
                    className="flex flex-col items-center gap-1.5 rounded-2xl p-1 text-center outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-sky-400"
                    key={tool.id}
                    onClick={() => {
                      onClose();
                      onOpenTool(tool.id);
                    }}
                    type="button"
                  >
                    <AppIcon className="h-14 w-14" name={tool.icon} />
                    <span className="line-clamp-1 text-[11px] font-medium text-white/90">
                      {tool.label}
                    </span>
                  </button>
                ))}
              </div>
              {shownTools.length === 0 && (
                <p className="py-8 text-center text-xs text-white/60">
                  No tools match “{query.trim()}”.
                </p>
              )}
            </>
          ) : (
            <>
              {showApps && (
                <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-6">
                  {shownApps.map((app) => (
                    <button
                      aria-label={`Open ${app.label}`}
                      className="flex flex-col items-center gap-1.5 rounded-2xl p-1 text-center outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-sky-400"
                      key={app.id}
                      onClick={() => {
                        onClose();
                        onOpenLauncher(app.id);
                      }}
                      type="button"
                    >
                      <AppIcon className="h-14 w-14" name={app.icon} />
                      <span className="line-clamp-1 text-[11px] font-medium text-white/90">
                        {app.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {showToolsFolder && (
                <button
                  aria-label="Open Tools folder"
                  className={`flex flex-col items-center gap-1.5 rounded-2xl p-1 text-center outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    showApps ? "mt-5" : ""
                  }`}
                  onClick={() => {
                    setFolderOpen(true);
                    setQuery("");
                  }}
                  type="button"
                >
                  <AppIcon className="h-14 w-14" name="tools" />
                  <span className="line-clamp-1 text-[11px] font-medium text-white/90">
                    Tools
                  </span>
                </button>
              )}

              {!showApps && !showToolsFolder && (
                <p className="py-8 text-center text-xs text-white/60">
                  No apps or folders match “{query.trim()}”.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
