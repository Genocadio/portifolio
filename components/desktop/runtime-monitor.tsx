"use client";

import { useEffect, useState } from "react";

type Metric = {
  id: string;
  label: string;
  value: string;
  description: string;
};

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export function RuntimeMonitor() {
  const [heap, setHeap] = useState("n/a");
  const [executionTime, setExecutionTime] = useState("n/a");
  const [fps, setFps] = useState("n/a");
  const [longTasks, setLongTasks] = useState("0");
  const [lcp, setLcp] = useState("n/a");
  const [networkRequests, setNetworkRequests] = useState("0");
  const [transferSize, setTransferSize] = useState("0 KB");
  const [responsiveness, setResponsiveness] = useState("n/a");
  const [pageLoad, setPageLoad] = useState("n/a");

  useEffect(() => {
    let frameCount = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let longTaskCount = 0;
    let longTaskDuration = 0;
    let worstInteraction = 0;
    let netCount = 0;
    let netSize = 0;
    let lcpValue = 0;

    const observers: PerformanceObserver[] = [];
    const observe = (type: string, callback: (entries: PerformanceEntry[]) => void, options?: PerformanceObserverInit) => {
      try {
        const observer = new PerformanceObserver((list) => callback(list.getEntries()));
        observer.observe({ type, buffered: true, ...options } as PerformanceObserverInit);
        observers.push(observer);
      } catch {
        // Unsupported entry type in this browser.
      }
    };

    observe("longtask", (entries) => {
      longTaskCount += entries.length;
      longTaskDuration += entries.reduce((sum, entry) => sum + entry.duration, 0);
      setLongTasks(String(longTaskCount));
      setExecutionTime(`${longTaskDuration.toFixed(0)} ms`);
    });

    observe("resource", (entries) => {
      netCount += entries.length;
      netSize += entries.reduce(
        (sum, entry) => sum + ((entry as PerformanceResourceTiming).transferSize || 0),
        0,
      );
      setNetworkRequests(String(netCount));
      setTransferSize(formatBytes(netSize));
    });

    observe("largest-contentful-paint", (entries) => {
      const last = entries[entries.length - 1];
      if (last) {
        lcpValue = last.startTime;
        setLcp(`${lcpValue.toFixed(0)} ms`);
      }
    });

    observe("event", (entries) => {
      entries.forEach((entry) => {
        const duration = (entry as PerformanceEventTiming).duration || 0;
        if (duration > worstInteraction) worstInteraction = duration;
      });
      setResponsiveness(worstInteraction ? `${worstInteraction.toFixed(0)} ms` : "n/a");
    }, { durationThreshold: 16 } as PerformanceObserverInit);

    const navigation = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    const pageLoadValue =
      navigation && navigation.loadEventEnd > 0
        ? `${(navigation.loadEventEnd / 1000).toFixed(2)} s`
        : "n/a";
    const scriptExecution =
      navigation && navigation.domContentLoadedEventEnd > 0
        ? `${(navigation.domContentLoadedEventEnd - navigation.responseEnd).toFixed(0)} ms`
        : "n/a";

    const tick = (now: number) => {
      if (document.visibilityState === "hidden") {
        rafId = 0;
        return;
      }
      frameCount += 1;
      if (now - lastTime >= 1000) {
        const fpsValue = Math.round((frameCount * 1000) / (now - lastTime));
        const memory = (performance as Performance & {
          memory?: { usedJSHeapSize: number };
        }).memory;
        setFps(String(fpsValue));
        setHeap(memory ? formatBytes(memory.usedJSHeapSize) : "n/a");
        setPageLoad(pageLoadValue);
        setExecutionTime((prev) => (prev === "n/a" ? scriptExecution : prev));
        frameCount = 0;
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const onVisibility = () => {
      if (document.visibilityState === "visible" && !rafId) {
        frameCount = 0;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  const metrics: Metric[] = [
    { id: "heap", label: "JS Heap Used", value: heap, description: "JavaScript memory currently used by the page." },
    { id: "execution", label: "Execution Time", value: executionTime, description: "Time spent executing scripts and building the DOM." },
    { id: "fps", label: "Frame Rate", value: `${fps} FPS`, description: "Frames rendered per second. Lower means jank." },
    { id: "longtasks", label: "Long Tasks", value: longTasks, description: "Tasks blocking the main thread for over 50 milliseconds." },
    { id: "lcp", label: "LCP", value: lcp, description: "Largest Contentful Paint: time to render the biggest visible element." },
    { id: "requests", label: "Network Requests", value: networkRequests, description: "Number of network requests made by the page." },
    { id: "transfer", label: "Transfer Size", value: transferSize, description: "Total bytes transferred over the network." },
    { id: "interaction", label: "Worst Interaction", value: responsiveness, description: "Slowest user interaction delay." },
    { id: "load", label: "Page Load", value: pageLoad, description: "Time until the page finished loading." },
  ];

  return (
    <div className="rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        App Monitor
      </p>
      <div className="mt-3 grid min-w-0 grid-cols-3 gap-2">
        {metrics.map((metric) => {
          return (
            <div className="group relative flex min-w-0 flex-col items-center justify-center rounded-lg border bg-background/60 px-1 py-2 text-center" key={metric.id}>
              <span className="break-words text-[10px] font-medium leading-tight text-muted-foreground group-hover:text-foreground">
                {metric.label}
              </span>
              <span className="font-mono text-sm font-semibold text-primary">
                {metric.value}
              </span>
              <span className="pointer-events-none absolute -top-2 left-1/2 z-20 hidden w-48 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-2 py-1.5 text-[10px] leading-snug text-popover-foreground shadow-lg group-hover:block">
                <span className="block font-medium">{metric.label}</span>
                <span className="block text-muted-foreground">{metric.description}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}