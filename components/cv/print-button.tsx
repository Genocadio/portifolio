"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      className="inline-flex items-center gap-2 rounded-full bg-[#e8ecf3] px-4 py-2 text-sm font-medium text-zinc-700 shadow-[6px_6px_12px_#c5cbd6,-6px_-6px_12px_#ffffff] transition-shadow active:shadow-[inset_4px_4px_8px_#c5cbd6,inset_-4px_-4px_8px_#ffffff]"
      onClick={() => window.print()}
      type="button"
    >
      <Printer className="h-3.5 w-3.5" />
      Save as PDF
    </button>
  );
}
