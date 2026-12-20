"use client";

import { useEffect, useState } from "react";
import type { PortfolioData } from "./data";
import { Desktop } from "@/components/desktop/desktop";
import { BootScreen } from "@/components/desktop/boot-screen";

interface PortfolioClientProps {
  data: PortfolioData;
  chatAvailable: boolean;
}

export function PortfolioClient({ data, chatAvailable }: PortfolioClientProps) {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setBooting(false);
    };
    const started = Date.now();
    const minimumMs = 600;
    let minimumTimer = 0;
    let cancelled = false;
    let onLoad: (() => void) | null = null;
    const fallbackTimer = window.setTimeout(finish, 3500);

    const wait = async () => {
      try {
        await document.fonts?.ready;
      } catch {
        // Ignore font errors and continue.
      }
      if (cancelled) return;
      if (document.readyState !== "complete") {
        await new Promise<void>((resolve) => {
          onLoad = () => resolve();
          window.addEventListener("load", onLoad, { once: true });
        });
      }
      if (cancelled) return;
      const remaining = Math.max(0, minimumMs - (Date.now() - started));
      minimumTimer = window.setTimeout(finish, remaining);
    };
    void wait();

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(minimumTimer);
      if (onLoad) window.removeEventListener("load", onLoad);
    };
  }, []);

  return (
    <>
      <Desktop chatAvailable={chatAvailable} data={data} />
      <BootScreen show={booting} />
    </>
  );
}
