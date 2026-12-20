"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Minus, Square, X } from "lucide-react";

export type LauncherId =
  | "recents"
  | "about"
  | "skills"
  | "projects"
  | "experience"
  | "contact"
  | "resume"
  | "explorer"
  | "browser"
  | "mail"
  | "pdf"
  | "chat"
  | "terminal"
  | "taskmanager"
  | "tools";

export type WindowKind =
  | "explorer"
  | "browser"
  | "viewer"
  | "terminal"
  | "chat"
  | "pdf"
  | "mail"
  | "taskmanager"
  | "tool";

export type ViewerPayload =
  | { type: "about" }
  | { type: "skills"; categoryIndex: number }
  | { type: "work" }
  | { type: "education" }
  | { type: "project"; source: "featured" | "additional"; index: number }
  | { type: "contact-form" }
  | { type: "resume" };

export function viewerKey(viewer: ViewerPayload) {
  switch (viewer.type) {
    case "skills":
      return `skills:${viewer.categoryIndex}`;
    case "project":
      return `project:${viewer.source}:${viewer.index}`;
    default:
      return viewer.type;
  }
}

export type DesktopWindowState = {
  id: string;
  kind: WindowKind;
  title: string;
  payload?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
};

interface DesktopWindowProps {
  win: DesktopWindowState;
  active: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onMove: (x: number, y: number) => void;
  children: React.ReactNode;
}

const TOP_BAR = 40;
const DOCK_SPACE = 80;

export function DesktopWindow({
  win,
  active,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}: DesktopWindowProps) {
  const dragState = useRef<{ dx: number; dy: number } | null>(null);
  const [isWindows, setIsWindows] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || "";
    setIsWindows(/Windows/i.test(ua) || /Win/i.test(platform));
  }, []);

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (win.maximized || window.innerWidth < 768) return;
    if ((event.target as HTMLElement).closest("button")) return;
    onFocus();
    dragState.current = {
      dx: event.clientX - win.x,
      dy: event.clientY - win.y,
    };
    const handleMove = (moveEvent: PointerEvent) => {
      const state = dragState.current;
      if (!state) return;
      const maxX = Math.max(0, window.innerWidth - Math.min(win.width, 240));
      const maxY = Math.max(TOP_BAR, window.innerHeight - DOCK_SPACE - 40);
      const nextX = Math.min(Math.max(0, moveEvent.clientX - state.dx), maxX);
      const nextY = Math.min(Math.max(TOP_BAR, moveEvent.clientY - state.dy), maxY);
      onMove(nextX, nextY);
    };
    const handleUp = () => {
      dragState.current = null;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const positionStyle: React.CSSProperties = win.maximized
    ? { left: 8, right: 8, top: TOP_BAR + 8, bottom: DOCK_SPACE, width: "auto", height: "auto" }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
      };

  return (
    <section
      aria-label={`${win.title} window`}
      data-desktop-window
      onPointerDown={onFocus}
      style={{ ...positionStyle, zIndex: win.z }}
      className={`window-in fixed flex flex-col overflow-hidden rounded-xl border shadow-[0_24px_70px_-16px_rgba(0,0,0,0.35)] dark:shadow-[0_24px_70px_-16px_rgba(0,0,0,0.7)] ${
        active
          ? "border-border bg-card dark:border-white/15 dark:bg-card"
          : "border-border bg-card dark:border-white/10 dark:bg-card/95"
      }`}
    >
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => {
          if (window.innerWidth >= 768) onToggleMaximize();
        }}
        className={`relative flex h-10 shrink-0 select-none items-center border-b ${
          isWindows ? "justify-start pl-3 pr-24" : "justify-center px-16"
        } ${
          win.maximized ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        } ${active ? "border-border bg-muted dark:border-white/10 dark:bg-muted/60" : "border-border bg-muted dark:border-white/10 dark:bg-muted/40"}`}
      >
        <div className={`group absolute ${isWindows ? "right-3" : "left-3"} flex items-center gap-2`}>
          {isWindows ? (
            <>
              <button
                aria-label={`Minimize ${win.title}`}
                className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#febc2e] text-black/60 transition-colors hover:bg-[#dea123]"
                onClick={onMinimize}
                title="Minimize"
                type="button"
              >
                <Minus aria-hidden="true" className="h-2 w-2 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
              <button
                aria-label={win.maximized ? "Restore window" : "Maximize window"}
                className="hidden h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#28c840] text-black/60 transition-colors hover:bg-[#1aad2c] md:grid"
                onClick={onToggleMaximize}
                title={win.maximized ? "Restore" : "Maximize"}
                type="button"
              >
                <Square aria-hidden="true" className="h-1.5 w-1.5 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
              <button
                aria-label={`Close ${win.title}`}
                className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#ff5f57] text-black/60 transition-colors hover:bg-[#e0443e]"
                onClick={onClose}
                title="Close"
                type="button"
              >
                <X aria-hidden="true" className="h-2 w-2 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
            </>
          ) : (
            <>
              <button
                aria-label={`Close ${win.title}`}
                className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#ff5f57] text-black/60 transition-colors hover:bg-[#e0443e]"
                onClick={onClose}
                title="Close"
                type="button"
              >
                <X aria-hidden="true" className="h-2 w-2 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
              <button
                aria-label={`Minimize ${win.title}`}
                className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#febc2e] text-black/60 transition-colors hover:bg-[#dea123]"
                onClick={onMinimize}
                title="Minimize"
                type="button"
              >
                <Minus aria-hidden="true" className="h-2 w-2 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
              <button
                aria-label={win.maximized ? "Restore window" : "Maximize window"}
                className="hidden h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#28c840] text-black/60 transition-colors hover:bg-[#1aad2c] md:grid"
                onClick={onToggleMaximize}
                title={win.maximized ? "Restore" : "Maximize"}
                type="button"
              >
                <Square aria-hidden="true" className="h-1.5 w-1.5 opacity-0 group-hover:opacity-100" strokeWidth={3} />
              </button>
            </>
          )}
        </div>
        <span className="truncate text-center text-xs font-semibold text-foreground/80">
          {win.title}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-card">{children}</div>
    </section>
  );
}
