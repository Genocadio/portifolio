import { execFile } from "node:child_process";
import { promises as dns } from "node:dns";
import { isIP } from "node:net";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HOST_RE = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
const BLOCKED = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i;

type Row = { label: string; value: string };
type Table = { headers: string[]; rows: string[][] };
type ToolResult = {
  summary?: Row[];
  fields?: Row[];
  table?: Table;
  meta?: string;
};

function runCommand(command: string, args: string[], timeoutMs: number) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(command, args, { timeout: timeoutMs, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        if (stdout || stderr) resolve({ stdout: stdout || "", stderr: stderr || "" });
        else reject(error);
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

function isPrivateAddress(ip: string) {
  if (ip.includes(":")) {
    const lower = ip.toLowerCase();
    return lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80");
  }
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

async function resolveTarget(target: string) {
  const host = target.trim().toLowerCase();
  if (!host || !HOST_RE.test(host) || BLOCKED.test(host)) {
    throw new Error("Enter a valid public host name or IP address.");
  }
  if (isIP(host)) {
    if (isPrivateAddress(host)) throw new Error("Local and private addresses are blocked.");
    return host;
  }
  const addresses = await dns.lookup(host, { all: true }).catch(() => []);
  if (addresses.length && addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error("This host points to a local or private address.");
  }
  return host;
}

async function whois(target: string): Promise<ToolResult> {
  const domain = target.replace(/^https?:\/\//i, "").split("/")[0].toLowerCase();
  if (!HOST_RE.test(domain)) throw new Error("Enter a valid domain name.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      signal: controller.signal,
      headers: {
        Accept: "application/rdap+json, application/json",
        "User-Agent": "Mozilla/5.0 (compatible; Gen-OS tools)",
      },
    });
    if (!response.ok) throw new Error(`No whois record found (HTTP ${response.status}).`);
    const data = (await response.json()) as Record<string, unknown>;

    const events = Array.isArray(data.events) ? (data.events as Array<{ eventAction?: string; eventDate?: string }>) : [];
    const getEvent = (action: string) => events.find((event) => event.eventAction === action)?.eventDate;

    const entities = Array.isArray(data.entities) ? (data.entities as Array<Record<string, unknown>>) : [];
    const registrarEntity = entities.find((entity) => {
      const roles = entity.roles;
      return Array.isArray(roles) && roles.includes("registrar");
    });
    const vcard = registrarEntity?.vcardArray;
    let registrar = "Unknown";
    if (Array.isArray(vcard) && Array.isArray(vcard[1])) {
      const fn = (vcard[1] as unknown[][]).find((entry) => entry[0] === "fn");
      if (fn && typeof fn[3] === "string") registrar = fn[3];
    }

    const nameServers = Array.isArray(data.nameservers)
      ? (data.nameservers as Array<{ ldhName?: string }>).map((ns) => ns.ldhName ?? "").filter(Boolean)
      : [];
    const statuses = Array.isArray(data.status) ? (data.status as string[]) : [];

    return {
      summary: [
        { label: "Domain", value: String(data.ldhName ?? domain).toUpperCase() },
        { label: "Registrar", value: registrar },
        { label: "Status", value: statuses[0] ?? "unknown" },
      ],
      fields: [
        { label: "Created", value: getEvent("registration") ?? "n/a" },
        { label: "Updated", value: getEvent("last changed") ?? "n/a" },
        { label: "Expires", value: getEvent("expiration") ?? "n/a" },
        { label: "Name Servers", value: nameServers.length ? nameServers.join(", ") : "n/a" },
        { label: "DNSSEC", value: String((data.secureDNS as { delegationSigned?: boolean } | undefined)?.delegationSigned ?? false) },
        { label: "Status", value: statuses.join(", ") || "n/a" },
      ],
      meta: "Live RDAP lookup from the server.",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function nslookup(target: string): Promise<ToolResult> {
  const host = target.trim().toLowerCase();
  if (!HOST_RE.test(host)) throw new Error("Enter a valid domain name.");
  const settled = await Promise.allSettled([
    dns.resolve4(host),
    dns.resolve6(host),
    dns.resolveMx(host),
    dns.resolveNs(host),
    dns.resolveTxt(host),
    dns.resolveCname(host),
  ]);
  const value = <T,>(result: PromiseSettledResult<T>, fallback: T): T =>
    result.status === "fulfilled" ? result.value : fallback;

  const a = value(settled[0], [] as string[]);
  const aaaa = value(settled[1], [] as string[]);
  const mx = value(settled[2], [] as Array<{ exchange: string; priority: number }>);
  const ns = value(settled[3], [] as string[]);
  const txt = value(settled[4], [] as string[][]);
  const cname = value(settled[5], [] as string[]);

  if (!a.length && !aaaa.length && !mx.length && !ns.length && !txt.length && !cname.length) {
    throw new Error("No DNS records found for this host.");
  }

  const fields: Row[] = [];
  if (a.length) fields.push({ label: "IPv4", value: a.join(", ") });
  if (aaaa.length) fields.push({ label: "IPv6", value: aaaa.join(", ") });
  if (cname.length) fields.push({ label: "CNAME", value: cname.join(", ") });
  if (ns.length) fields.push({ label: "NS", value: ns.join(", ") });
  if (mx.length) fields.push({ label: "MX", value: mx.map((entry) => `${entry.priority} ${entry.exchange}`).join(", ") });
  if (txt.length) fields.push({ label: "TXT", value: txt.map((entry) => entry.join(" ")).join(" | ") });

  return {
    summary: [
      { label: "Name", value: host },
      { label: "Records", value: String(fields.length) },
    ],
    fields,
    meta: "Live DNS lookup from the server.",
  };
}

async function ping(target: string): Promise<ToolResult> {
  const isWindows = process.platform === "win32";
  const args = isWindows
    ? ["-n", "4", "-w", "2000", target]
    : process.platform === "darwin"
      ? ["-c", "4", "-W", "2000", target]
      : ["-c", "4", "-W", "2", target];
  const { stdout } = await runCommand("ping", args, 15_000);

  const times: number[] = [];
  const rows: string[][] = [];
  let seq = 0;
  for (const line of stdout.split(/\r?\n/)) {
    const match = line.match(/time[=<]\s*([\d.]+)\s*ms/i);
    if (match) {
      seq += 1;
      const ms = Number(match[1]);
      times.push(ms);
      const ttl = line.match(/ttl[=:]\s*(\d+)/i)?.[1] ?? "n/a";
      rows.push([String(seq), ttl, `${ms} ms`]);
    }
  }
  if (!times.length) throw new Error("Host did not respond to ping.");

  const transmitted = 4;
  const received = times.length;
  const min = Math.min(...times);
  const max = Math.max(...times);
  const avg = times.reduce((sum, value) => sum + value, 0) / times.length;
  const loss = Math.round(((transmitted - received) / transmitted) * 100);

  return {
    summary: [
      { label: "Host", value: target },
      { label: "Transmitted", value: String(transmitted) },
      { label: "Received", value: String(received) },
      { label: "Packet loss", value: `${loss}%` },
      { label: "Min", value: `${min.toFixed(1)} ms` },
      { label: "Avg", value: `${avg.toFixed(1)} ms` },
      { label: "Max", value: `${max.toFixed(1)} ms` },
    ],
    table: { headers: ["Seq", "TTL", "Time"], rows },
    meta: "Live ping from the server.",
  };
}

async function traceroute(target: string): Promise<ToolResult> {
  const isWindows = process.platform === "win32";
  const args = isWindows ? ["-h", "30", "-w", "1500", target] : ["-m", "30", "-w", "2", "-q", "1", target];
  const { stdout } = await runCommand(isWindows ? "tracert" : "traceroute", args, 40_000);

  const rows: string[][] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const match = line.trim().match(/^(\d+)\s+(.*)$/);
    if (!match) continue;
    const hop = match[1];
    const rest = match[2].trim();
    if (/^\*+$/.test(rest.replace(/\s+/g, ""))) {
      rows.push([hop, "*", "*", "*"]);
      continue;
    }
    const ipMatch = rest.match(/\((\d{1,3}(?:\.\d{1,3}){3})\)/);
    const timeMatch = rest.match(/([\d.]+)\s*ms/);
    const label = rest.replace(/\s*\([^)]*\)/, "").replace(/\s+[\d.]+\s*ms.*$/, "").trim();
    rows.push([hop, label || ipMatch?.[1] || "*", ipMatch?.[1] ?? "*", timeMatch ? `${timeMatch[1]} ms` : "*"]);
  }
  if (!rows.length) throw new Error("Traceroute returned no hops.");

  return {
    summary: [
      { label: "Host", value: target },
      { label: "Hops", value: String(rows.length) },
      { label: "Max hops", value: "30" },
    ],
    table: { headers: ["#", "Host", "IP", "Time"], rows },
    meta: "Live traceroute from the server.",
  };
}

export async function POST(request: Request) {
  let body: { tool?: string; target?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const tool = String(body.tool ?? "");
  const target = String(body.target ?? "").trim();

  if (!["whois", "nslookup", "ping", "traceroute"].includes(tool)) {
    return Response.json({ error: "Unknown tool." }, { status: 400 });
  }

  try {
    const host = tool === "whois" ? target : await resolveTarget(target);
    const result =
      tool === "whois"
        ? await whois(host)
        : tool === "nslookup"
          ? await nslookup(host)
          : tool === "ping"
            ? await ping(host)
            : await traceroute(host);
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The tool failed.";
    return Response.json({ error: message }, { status: 502 });
  }
}