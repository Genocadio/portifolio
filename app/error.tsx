"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-black p-6 text-white">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-sm leading-6 text-white/60">
          The page could not load. Reload to try again.
        </p>
        <div className="flex items-center gap-2">
          <button
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black"
            onClick={() => reset()}
            type="button"
          >
            Try again
          </button>
          <button
            className="rounded-full border border-white/25 px-4 py-2 text-sm font-medium text-white"
            onClick={() => window.location.reload()}
            type="button"
          >
            Reload
          </button>
        </div>
      </div>
    </main>
  );
}
