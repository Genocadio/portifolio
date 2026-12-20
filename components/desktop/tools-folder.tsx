"use client";

import { AppIcon, type AppIconName } from "@/components/desktop/icons";

const TOOLS: { id: string; label: string; icon: AppIconName }[] = [
  { id: "whois", label: "whois", icon: "whois" },
  { id: "traceroute", label: "traceroute", icon: "traceroute" },
  { id: "ping", label: "ping", icon: "ping" },
  { id: "nslookup", label: "nslookup", icon: "nslookup" },
];

export function ToolsFolder({ onOpenTool }: { onOpenTool: (tool: string) => void }) {
  return (
    <div className="grid w-28 grid-cols-2 gap-x-2 gap-y-2 self-start">
      {TOOLS.map((tool) => (
        <button
          className="flex flex-col items-center gap-1 rounded-xl text-center outline-none focus-visible:ring-2 focus-visible:ring-primary"
          key={tool.id}
          onClick={() => onOpenTool(tool.id)}
          type="button"
        >
          <AppIcon className="h-12 w-12 transition-transform hover:-translate-y-0.5" name={tool.icon} />
          <span className="text-center text-[10px] font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
            {tool.label}
          </span>
        </button>
      ))}
    </div>
  );
}
