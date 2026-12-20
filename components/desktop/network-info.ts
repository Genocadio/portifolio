export type NetworkMeta = {
  ip: string;
  isp: string;
  asn: string;
  city: string;
  country: string;
};

export type VisitorInfo = {
  browser: string;
  os: string;
  language: string;
  timezone: string;
  screen: string;
  cores: string;
  connection: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function fetchJson(url: string, timeoutMs = 8_000): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return isRecord(data) ? data : null;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

function normalizeIpinfo(data: Record<string, unknown> | null): NetworkMeta | null {
  if (!data || typeof data.ip !== "string") return null;
  const org = typeof data.org === "string" ? data.org : "";
  const match = org.match(/^AS(\d+)\s+(.*)$/i);
  return {
    ip: data.ip,
    isp: match ? match[2] : org,
    asn: match ? `AS${match[1]}` : "",
    city: typeof data.city === "string" ? data.city : "",
    country: typeof data.country === "string" ? data.country : "",
  };
}

function normalizeIpwhois(data: Record<string, unknown> | null): NetworkMeta | null {
  if (!data || data.success === false || typeof data.ip !== "string") return null;
  const connection = isRecord(data.connection) ? data.connection : {};
  const asn = connection.asn;
  return {
    ip: data.ip,
    isp: typeof connection.isp === "string" ? connection.isp : typeof connection.org === "string" ? connection.org : "",
    asn: typeof asn === "number" || typeof asn === "string" ? `AS${asn}` : "",
    city: typeof data.city === "string" ? data.city : "",
    country: typeof data.country === "string" ? data.country : "",
  };
}

let cachedMeta: NetworkMeta | null = null;
let pendingMeta: Promise<NetworkMeta | null> | null = null;

export async function loadNetworkMeta(): Promise<NetworkMeta | null> {
  if (cachedMeta) return cachedMeta;
  if (pendingMeta) return pendingMeta;
  pendingMeta = (async () => {
    const primary = normalizeIpinfo(await fetchJson("https://ipinfo.io/json"));
    if (primary) {
      cachedMeta = primary;
      return primary;
    }
    const fallback = normalizeIpwhois(await fetchJson("https://ipwho.is/"));
    if (fallback) {
      cachedMeta = fallback;
      return fallback;
    }
    return null;
  })().finally(() => {
    pendingMeta = null;
  });
  return pendingMeta;
}

export function describeBrowser(userAgent: string) {
  const edge = userAgent.match(/Edg\/(\d+)/);
  if (edge) return `Edge ${edge[1]}`;
  const opera = userAgent.match(/OPR\/(\d+)/);
  if (opera) return `Opera ${opera[1]}`;
  const firefox = userAgent.match(/Firefox\/(\d+)/);
  if (firefox) return `Firefox ${firefox[1]}`;
  const chrome = userAgent.match(/Chrome\/(\d+)/);
  if (chrome) return `Chrome ${chrome[1]}`;
  const safari = userAgent.match(/Version\/(\d+).*Safari/);
  if (safari) return `Safari ${safari[1]}`;
  return "Unknown browser";
}

export function describeOs(userAgent: string) {
  if (/Windows NT 10/.test(userAgent)) return "Windows 10/11";
  if (/Windows/.test(userAgent)) return "Windows";
  if (/Android/.test(userAgent)) return "Android";
  if (/iPhone|iPad|iPod/.test(userAgent)) return "iOS / iPadOS";
  if (/Mac OS X/.test(userAgent)) return "macOS";
  if (/CrOS/.test(userAgent)) return "ChromeOS";
  if (/Linux/.test(userAgent)) return "Linux";
  return "Unknown OS";
}

export function readVisitorInfo(): VisitorInfo {
  const connection = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
  const cores = navigator.hardwareConcurrency;
  return {
    browser: describeBrowser(navigator.userAgent),
    os: describeOs(navigator.userAgent),
    language: navigator.language || "—",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "—",
    screen: `${window.screen.width}×${window.screen.height}`,
    cores: cores ? `${cores} threads` : "—",
    connection: navigator.onLine
      ? connection?.effectiveType
        ? `Online · ${connection.effectiveType}`
        : "Online"
      : "Offline",
  };
}
