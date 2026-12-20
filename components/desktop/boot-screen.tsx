"use client";

import { useEffect, useState } from "react";

// The boot screen fades out with CSS, then removes itself from the page.
export function BootScreen({ show }: { show: boolean }) {
  const [rendered, setRendered] = useState(show);

  useEffect(() => {
    if (show) {
      setRendered(true);
      return;
    }
    const timer = window.setTimeout(() => setRendered(false), 420);
    return () => window.clearTimeout(timer);
  }, [show]);

  if (!rendered) return null;

  return (
    <div
      aria-label="Loading"
      aria-live="polite"
      className={`boot-screen fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-10 bg-black text-white ${
        show ? "" : "boot-exit"
      }`}
      role="status"
    >
      <p className="boot-title text-5xl font-semibold tracking-tight sm:text-6xl">
        Welcome
      </p>
      <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/15">
        <span className="boot-bar block h-full w-1/2 rounded-full bg-white/85" />
      </div>
    </div>
  );
}
