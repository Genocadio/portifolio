"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Gauge,
  Info,
  RotateCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadNetworkMeta, type NetworkMeta } from "@/components/desktop/network-info";

const PING_BASE = "https://speed.cloudflare.com/__down?bytes=0";
const DOWNLOAD_URL = "https://speed.cloudflare.com/__down?bytes=5000000";
const LIVE_DOWNLOAD_URL = "https://speed.cloudflare.com/__down?bytes=400000";
const UPLOAD_URL = "https://speed.cloudflare.com/__up";
const UPLOAD_BYTES = 2_000_000;
const LIVE_DOWNLOAD_BYTES = 400_000;
const LIVE_UPLOAD_BYTES = 200_000;
const LIVE_INTERVAL_MS = 30_000;

type SpeedResult = {
  ping: number;
  jitter: number;
  download: number;
  upload: number;
};

type TestStage = "idle" | "ping" | "download" | "upload";

function cacheBust() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function mbps(bytes: number, seconds: number) {
  if (seconds <= 0 || bytes <= 0) return null;
  return (bytes * 8) / (seconds * 1_000_000);
}

async function fetchWithTimeout(
  input: string,
  timeoutMs: number,
  init: RequestInit = {},
  signal?: AbortSignal,
) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  try {
    return await fetch(input, { ...init, cache: "no-store", signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

async function measureLatency(signal?: AbortSignal) {
  const started = performance.now();
  const response = await fetchWithTimeout(`${PING_BASE}&cb=${cacheBust()}`, 8_000, {}, signal);
  if (!response.ok) throw new Error("Ping failed");
  await response.arrayBuffer();
  return performance.now() - started;
}

function jitterOf(samples: number[]) {
  if (samples.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < samples.length; i += 1) {
    total += Math.abs(samples[i] - samples[i - 1]);
  }
  return total / (samples.length - 1);
}

function uploadWithProgress(
  url: string,
  bytes: number,
  onProgress: (speed: number) => void,
  timeoutMs = 45_000,
) {
  return new Promise<number>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const started = performance.now();
    xhr.open("POST", url);
    xhr.timeout = timeoutMs;
    xhr.upload.onprogress = (event) => {
      const seconds = (performance.now() - started) / 1000;
      const speed = mbps(event.loaded, seconds);
      if (speed !== null) onProgress(speed);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((performance.now() - started) / 1000);
      } else {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.ontimeout = () => reject(new Error("Upload timed out"));
    xhr.onabort = () => reject(new Error("Upload aborted"));
    xhr.send(new Uint8Array(bytes));
  });
}

export function SpeedControl() {
  const [ping, setPing] = useState<number | null>(null);
  const [jitter, setJitter] = useState<number | null>(null);
  const [down, setDown] = useState<number | null>(null);
  const [up, setUp] = useState<number | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<TestStage>("idle");
  const [hasResult, setHasResult] = useState(false);
  const [edge, setEdge] = useState("");
  const [error, setError] = useState("");
  const [meta, setMeta] = useState<NetworkMeta | null>(null);
  const [metaLoaded, setMetaLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<number[]>([]);
  const runningRef = useRef(false);
  const lastPaintRef = useRef(0);
  const running = stage !== "idle";

  const paintLive = (setter: (value: number) => void) => (value: number) => {
    const now = performance.now();
    if (now - lastPaintRef.current < 120) return;
    lastPaintRef.current = now;
    setter(value);
  };

  // Live probes run only while the speed panel is open and the tab is visible.
  useEffect(() => {
    if (!open) return;
    let active = true;
    const controller = new AbortController();
    const { signal } = controller;

    const measureLive = async () => {
      if (runningRef.current || signal.aborted) return;
      try {
        const ms = await measureLatency(signal);
        if (!active) return;
        historyRef.current.push(ms);
        if (historyRef.current.length > 5) historyRef.current.shift();
        setPing(ms);
        setJitter(historyRef.current.length > 1 ? jitterOf(historyRef.current) : null);
        setOnline(true);
      } catch {
        if (!active) return;
        setOnline(false);
      }
      if (!active || runningRef.current) return;
      try {
        const started = performance.now();
        const response = await fetchWithTimeout(
          `${LIVE_DOWNLOAD_URL}&cb=${cacheBust()}`,
          15_000,
          {},
          signal,
        );
        if (response.ok) {
          const buffer = await response.arrayBuffer();
          if (!active || runningRef.current) return;
          const speed = mbps(buffer.byteLength, (performance.now() - started) / 1000);
          if (speed !== null) setDown(speed);
        }
      } catch {
        // Keep the last download value when a live probe fails.
      }
      if (!active || runningRef.current) return;
      try {
        const started = performance.now();
        const response = await fetchWithTimeout(
          `${UPLOAD_URL}?cb=${cacheBust()}`,
          15_000,
          { method: "POST", body: new Uint8Array(LIVE_UPLOAD_BYTES) },
          signal,
        );
        if (response.ok) {
          await response.arrayBuffer();
          if (!active || runningRef.current) return;
          const speed = mbps(LIVE_UPLOAD_BYTES, (performance.now() - started) / 1000);
          if (speed !== null) setUp(speed);
        }
      } catch {
        // Keep the last upload value when a live probe fails.
      }
    };

    const runIfVisible = () => {
      if (document.visibilityState === "visible") void measureLive();
    };

    runIfVisible();
    const timer = window.setInterval(runIfVisible, LIVE_INTERVAL_MS);
    document.addEventListener("visibilitychange", runIfVisible);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", runIfVisible);
    };
  }, [open]);

  useEffect(() => {
    let active = true;
    void loadNetworkMeta().then((value) => {
      if (!active) return;
      setMeta(value);
      setMetaLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function runTest() {
    if (runningRef.current) return;
    runningRef.current = true;
    setError("");
    setHasResult(false);
    setEdge("");
    try {
      setStage("ping");
      const samples: number[] = [];
      for (let i = 0; i < 5; i += 1) {
        const sample = await measureLatency();
        samples.push(sample);
        setPing(samples.reduce((total, value) => total + value, 0) / samples.length);
      }
      const measuredPing = samples.reduce((total, value) => total + value, 0) / samples.length;
      const measuredJitter = jitterOf(samples);
      historyRef.current = [...samples];
      setPing(measuredPing);
      setJitter(measuredJitter);
      setOnline(true);

      setStage("download");
      const downloadStarted = performance.now();
      const downloadResponse = await fetchWithTimeout(
        `${DOWNLOAD_URL}&cb=${cacheBust()}`,
        45_000,
      );
      if (!downloadResponse.ok) throw new Error("Download failed");
      const colo = downloadResponse.headers.get("cf-meta-colo");
      if (colo) setEdge(colo);
      let downloadBytes = 0;
      const paintDownload = paintLive(setDown);
      const reader = downloadResponse.body?.getReader();
      if (reader) {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          downloadBytes += chunk.value.byteLength;
          const speed = mbps(downloadBytes, (performance.now() - downloadStarted) / 1000);
          if (speed !== null) paintDownload(speed);
        }
      } else {
        downloadBytes = (await downloadResponse.arrayBuffer()).byteLength;
      }
      const downloadSeconds = (performance.now() - downloadStarted) / 1000;
      const measuredDownload = mbps(downloadBytes, downloadSeconds);
      if (measuredDownload === null) throw new Error("No download data");
      setDown(measuredDownload);

      setStage("upload");
      const uploadSeconds = await uploadWithProgress(
        `${UPLOAD_URL}?cb=${cacheBust()}`,
        UPLOAD_BYTES,
        paintLive(setUp),
      );
      const measuredUpload = mbps(UPLOAD_BYTES, uploadSeconds);
      if (measuredUpload === null) throw new Error("Upload failed");
      setUp(measuredUpload);

      setHasResult(true);
    } catch (testError) {
      const message = testError instanceof Error ? testError.message : "";
      const timedOut = message.toLowerCase().includes("timed out") ||
        message.toLowerCase().includes("aborted");
      setError(
        timedOut
          ? "The speed test timed out. Try again."
          : "Could not finish the speed test. Check your connection and try again.",
      );
      setOnline(false);
    } finally {
      runningRef.current = false;
      setStage("idle");
    }
  }

  const pingColor =
    online === false
      ? "text-rose-500"
      : ping === null
        ? "text-muted-foreground"
        : ping < 100
          ? "text-emerald-500"
          : ping < 250
            ? "text-amber-500"
            : "text-rose-500";

  const stageLabel =
    stage === "ping"
      ? "Testing latency…"
      : stage === "download"
        ? "Testing download…"
        : stage === "upload"
          ? "Testing upload…"
          : "";

  const metaPending = !metaLoaded;

  const detailRows: { label: string; value: string }[] = [
    {
      label: "Internet provider",
      value: metaPending
        ? "Checking…"
        : meta
          ? [meta.isp, meta.asn].filter(Boolean).join(" · ") || "Unavailable"
          : "Unavailable",
    },
    {
      label: "Location (approx.)",
      value: metaPending
        ? "Checking…"
        : meta
          ? [meta.city, meta.country].filter(Boolean).join(", ") || "Unavailable"
          : "Unavailable",
    },
    {
      label: "Speed test server",
      value: edge ? `Cloudflare · ${edge}` : "Cloudflare",
    },
    {
      label: "Your IP address",
      value: metaPending ? "Checking…" : meta?.ip || "Unavailable",
    },
  ];

  return (
    <div ref={containerRef}>
      <button
        aria-expanded={open}
        aria-label={`Internet speed. Download ${down === null ? "measuring" : `${down.toFixed(1)} megabits per second`}. Upload ${up === null ? "measuring" : `${up.toFixed(1)} megabits per second`}. Ping ${ping === null ? "measuring" : `${Math.round(ping)} milliseconds`}.`}
        className="touch-target flex h-7 items-center gap-2 rounded-full border border-border/50 bg-background/50 px-2.5 font-mono text-[10px] text-muted-foreground backdrop-blur transition-colors hover:border-primary/40 hover:text-foreground"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {online === false ? (
          <WifiOff className={`h-3 w-3 ${pingColor}`} />
        ) : (
          <Wifi className={`h-3 w-3 ${pingColor}`} />
        )}
        <span className="flex items-center gap-0.5 tabular-nums" title="Live download speed">
          <ArrowDown aria-hidden="true" className="h-3 w-3 text-emerald-500" />
          <span className="text-foreground">{down === null ? "…" : down.toFixed(1)}</span>
          <span className="hidden lg:inline">Mbps</span>
        </span>
        <span className="flex items-center gap-0.5 tabular-nums" title="Live upload speed">
          <ArrowUp aria-hidden="true" className="h-3 w-3 text-sky-500" />
          <span className="text-foreground">{up === null ? "…" : up.toFixed(1)}</span>
          <span className="hidden lg:inline">Mbps</span>
        </span>
        <span className={`hidden tabular-nums md:inline ${pingColor}`} title="Live ping">
          {ping === null ? (online === false ? "offline" : "…") : `${Math.round(ping)} ms`}
        </span>
      </button>

      {open && (
        <div className="fixed right-2 top-12 z-[960] max-h-[calc(100dvh-4rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-border/60 bg-popover/95 p-4 text-popover-foreground shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
              <Gauge aria-hidden="true" className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold">Internet speed</p>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {online === null
              ? "Checking your connection…"
              : online
                ? `Live · ↓ ${down === null ? "…" : down.toFixed(1)} Mbps · ↑ ${
                    up === null ? "…" : up.toFixed(1)
                  } Mbps · ${ping === null ? "…" : Math.round(ping)} ms`
                : "Offline, or the test service cannot be reached."}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
              <p className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                <ArrowDown aria-hidden="true" className="h-3 w-3" /> Download
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {down !== null ? down.toFixed(1) : "…"}
                <span className="ml-1 text-xs font-normal text-muted-foreground">Mbps</span>
              </p>
              {stage === "download" && (
                <p className="mt-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                  measuring…
                </p>
              )}
            </div>
            <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3">
              <p className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-sky-600 dark:text-sky-400">
                <ArrowUp aria-hidden="true" className="h-3 w-3" /> Upload
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {up !== null ? up.toFixed(1) : "…"}
                <span className="ml-1 text-xs font-normal text-muted-foreground">Mbps</span>
              </p>
              {stage === "upload" && (
                <p className="mt-0.5 font-mono text-[10px] text-sky-600 dark:text-sky-400">
                  measuring…
                </p>
              )}
            </div>
            <div className="rounded-xl border bg-background/50 p-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Ping
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {ping !== null ? Math.round(ping) : "…"}
                <span className="ml-1 text-xs font-normal text-muted-foreground">ms</span>
              </p>
            </div>
            <div className="rounded-xl border bg-background/50 p-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Jitter
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                {jitter !== null ? Math.round(jitter) : "…"}
                <span className="ml-1 text-xs font-normal text-muted-foreground">ms</span>
              </p>
            </div>
          </div>

          {stageLabel && (
            <div className="mt-2" role="status">
              <p className="font-mono text-[11px] text-muted-foreground">{stageLabel}</p>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    stage === "download"
                      ? "bg-emerald-500"
                      : stage === "upload"
                        ? "bg-sky-500"
                        : "bg-amber-500"
                  }`}
                  style={{ animation: "speed-slide 1s ease-in-out infinite alternate" }}
                />
              </div>
            </div>
          )}
          {error && (
            <p className="mt-2 text-xs text-destructive" role="alert">
              {error}
            </p>
          )}

          <div className="mt-3 space-y-1.5 rounded-xl border bg-background/50 p-3">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Connection details
              <Info aria-hidden="true" className="h-3 w-3" />
            </p>
            <dl className="space-y-1.5">
              {detailRows.map((row) => (
                <div className="flex items-start justify-between gap-3 text-[11px]" key={row.label}>
                  <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
                  <dd className="break-all text-right font-mono text-[10px] text-foreground">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <Button
            className="mt-3 w-full"
            disabled={running}
            onClick={() => void runTest()}
            size="sm"
            type="button"
          >
            <RotateCw aria-hidden="true" className={`h-3.5 w-3.5 ${running ? "animate-spin" : ""}`} />
            {running ? "Testing…" : hasResult ? "Test again" : "Run speed test"}
          </Button>
        </div>
      )}
    </div>
  );
}
