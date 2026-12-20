"use client";

import { Play, Terminal as TerminalIcon } from "lucide-react";
import { useState } from "react";

type Row = { label: string; value: string };
type Table = { headers: string[]; rows: string[][] };
type Result = {
  summary?: Row[];
  fields?: Row[];
  table?: Table;
  meta?: string;
};

const TOOLS: Record<
  string,
  { title: string; placeholder: string; does: string; returns: string }
> = {
  whois: {
    title: "whois",
    placeholder: "example.com",
    does: "Looks up who owns a domain name and when it was registered.",
    returns: "Registrar, key dates, name servers and domain status.",
  },
  traceroute: {
    title: "traceroute",
    placeholder: "example.com",
    does: "Shows each network hop on the way to a host.",
    returns: "A hop list with IP address and latency for each step.",
  },
  ping: {
    title: "ping",
    placeholder: "example.com",
    does: "Checks if a host answers and how fast it answers.",
    returns: "Reachability, packet loss and round-trip time.",
  },
  nslookup: {
    title: "nslookup",
    placeholder: "example.com",
    does: "Finds the DNS records for a host name.",
    returns: "A, AAAA, MX, NS and TXT records.",
  },
};

function ResultView({ result }: { result: Result }) {
  return (
    <div className="space-y-4 rounded-xl border bg-background p-4">
      {result.summary && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {result.summary.map((row) => (
            <div className="rounded-lg border bg-background px-3 py-2" key={row.label}>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{row.label}</p>
              <p className="truncate font-mono text-xs font-medium">{row.value}</p>
            </div>
          ))}
        </div>
      )}
      {result.fields && (
        <dl className="divide-y rounded-lg border bg-background">
          {result.fields.map((row) => (
            <div className="flex items-start justify-between gap-4 px-3 py-2" key={row.label}>
              <dt className="shrink-0 text-xs text-muted-foreground">{row.label}</dt>
              <dd className="break-words text-right font-mono text-xs font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {result.table && (
        <div className="overflow-x-auto rounded-lg border bg-background">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-muted">
              <tr>
                {result.table.headers.map((header) => (
                  <th className="px-3 py-2 font-medium text-muted-foreground" key={header}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {result.table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, cellIndex) => (
                    <td className="px-3 py-2 font-mono" key={cellIndex}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.meta && <p className="text-[10px] text-muted-foreground">{result.meta}</p>}
    </div>
  );
}

export function ToolApp({ tool }: { tool: string }) {
  const config = TOOLS[tool] ?? TOOLS.ping;
  const [target, setTarget] = useState("");
  const [output, setOutput] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  const trimmed = target.trim();

  const run = async () => {
    const value = target.trim();
    if (!value || running) return;
    setRunning(true);
    setOutput(null);
    setError("");
    try {
      const response = await fetch("/api/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: config.title, target: value }),
      });
      const data = (await response.json()) as Result & { error?: string };
      if (!response.ok) throw new Error(data.error || "The tool failed.");
      setOutput(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The tool failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <TerminalIcon aria-hidden="true" className="h-5 w-5 text-primary" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {config.title}
              </p>
              <h2 className="text-xl font-bold tracking-tight">{config.title}</h2>
            </div>
          </div>
          {running ? (
            <div className="rounded-xl border bg-background p-4 text-xs text-muted-foreground">Running...</div>
          ) : error ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">{error}</div>
          ) : output ? (
            <ResultView result={output} />
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed bg-background p-4 text-xs text-muted-foreground">
              <div>
                <p className="font-semibold text-foreground">What it does</p>
                <p className="mt-0.5 leading-5">{config.does}</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">What it returns</p>
                <p className="mt-0.5 leading-5">{config.returns}</p>
              </div>
              <p className="text-[11px]">Enter a domain in the box below and press Run.</p>
            </div>
          )}
        </div>
      </div>
      <form
        className="flex shrink-0 items-center gap-2 border-t border-border bg-background px-3 py-2 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/70 sm:px-5"
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-primary/30">
          <TerminalIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            aria-label={`${config.title} target`}
            autoCapitalize="off"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none placeholder:text-muted-foreground sm:text-sm"
            onChange={(event) => setTarget(event.target.value)}
            placeholder={config.placeholder}
            spellCheck={false}
            type="text"
            value={target}
          />
        </div>
        <button
          className={`${
            trimmed ? "flex" : "hidden"
          } shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-60 sm:flex sm:text-sm`}
          disabled={running || !trimmed}
          type="submit"
        >
          <Play aria-hidden="true" className="h-3.5 w-3.5" />
          Run
        </button>
      </form>
    </div>
  );
}