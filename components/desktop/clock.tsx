"use client";

import { useSyncExternalStore } from "react";

// One shared one-second clock. Only the small components that show the time re-render.
let currentTime: Date | null = null;
const listeners = new Set<() => void>();
let timer: number | null = null;

function emit() {
  currentTime = new Date();
  listeners.forEach((listener) => listener());
}

function startTimer() {
  if (timer !== null) return;
  emit();
  timer = window.setInterval(emit, 1000);
}

function stopTimer() {
  if (timer === null) return;
  window.clearInterval(timer);
  timer = null;
}

function onVisibility() {
  if (document.visibilityState === "visible") startTimer();
  else stopTimer();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState === "visible") startTimer();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      document.removeEventListener("visibilitychange", onVisibility);
      stopTimer();
    }
  };
}

function getSnapshot() {
  return currentTime;
}

function getServerSnapshot() {
  return null;
}

export function useNow(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function ClockTime({ className }: { className?: string }) {
  const now = useNow();
  return (
    <span className={className}>
      {now ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--"}
    </span>
  );
}

export function ClockDate({ className }: { className?: string }) {
  const now = useNow();
  return (
    <span className={className}>
      {now ? now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) : ""}
    </span>
  );
}
