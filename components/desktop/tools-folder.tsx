"use client";

import { Globe, Radio, Route, Search } from "lucide-react";

const TOOLS = [
  { id: "whois", label: "whois", icon: Globe, color: "bg-sky-500 text-white" },
  { id: "traceroute", label: "traceroute", icon: Route, color: "bg-violet-500 text-white" },
  { id: "ping", label: "ping", icon: Radio, color: "bg-emerald-500 text-white" },
  { id: "nslookup", label: "nslookup", icon: Search, color: "bg-amber-500 text-white" },
];

export function ToolsFolder({ onOpenTool }: { onOpenTool: (tool: string) => void }) {
  return (
    <div className="grid w-44 grid-cols-2 gap-x-4 gap-y-3 self-start rounded-2xl border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        return (
          <button
            className="flex flex-col items-center gap-1 rounded-xl p-2 text-center hover:bg-muted/70"
            key={tool.id}
            onClick={() => onOpenTool(tool.id)}
            type="button"
          >
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${tool.color}`}>
              <Icon aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-medium">{tool.label}</span>
          </button>
        );
      })}
    </div>
  );
}