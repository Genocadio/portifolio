"use client";

import { Activity, Cpu, X } from "lucide-react";

export type TaskProcess = {
  id: string;
  title: string;
  kind: string;
  usage: number;
};

export function TaskManagerApp({
  processes,
  onKill,
}: {
  processes: TaskProcess[];
  onKill: (id: string) => void;
}) {
  const total = processes.reduce((sum, process) => sum + process.usage, 0) || 1;
  return (
    <div className="space-y-4 p-5 sm:p-7">
      <div className="flex items-center gap-2">
        <Activity aria-hidden="true" className="h-5 w-5 text-primary" />
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            taskmgr
          </p>
          <h2 className="text-xl font-bold tracking-tight">Task manager</h2>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Running processes. Kill a process to free resources. Illustrative usage.
      </p>
      <div className="space-y-2">
        {processes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No processes running.</p>
        ) : (
          processes.map((process) => (
            <div
              className="group relative flex items-center gap-3 rounded-xl border bg-background/60 p-3"
              key={process.id}
            >
              <span className="pointer-events-none absolute -top-2 left-1/2 z-20 hidden w-56 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-2 py-1 text-[10px] leading-snug text-popover-foreground shadow-lg group-hover:block">
                {process.title}: a {process.kind} process using about {process.usage}% of page load. Kill it to free resources.
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Cpu aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{process.title}</p>
                <p className="font-mono text-[10px] text-muted-foreground">
                  {process.kind} · {process.usage}% of page load
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, (process.usage / total) * 100)}%` }}
                  />
                </div>
              </div>
              <button
                aria-label={`Kill ${process.title}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border bg-background text-destructive transition-colors hover:bg-destructive/10"
                onClick={() => onKill(process.id)}
                type="button"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}