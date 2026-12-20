import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BLOCKED_HOST = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i;
const MAX_HTML_LENGTH = 4_000_000;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isPrivateAddress(ip: string) {
  if (ip.includes(":")) {
    const lower = ip.toLowerCase();
    return (
      lower === "::1" ||
      lower === "::" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80") ||
      lower.startsWith("::ffff:127.") ||
      lower.startsWith("::ffff:10.") ||
      lower.startsWith("::ffff:192.168.")
    );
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

async function readCappedText(response: Response, limit: number): Promise<string | null> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let out = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > limit) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel errors.
        }
        return null;
      }
      out += decoder.decode(value, { stream: true });
    }
    out += decoder.decode();
    return out;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore release errors.
    }
  }
}

function htmlResponse(body: string, status: number) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function messagePage(title: string, message: string, url?: string) {
  const link = url
    ? `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open this page in a new tab</a></p>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(
    title,
  )}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#0b0d12;color:#e5e7eb;padding:24px}main{max-width:460px;text-align:center}h1{font-size:16px;margin:0 0 10px}p{font-size:12px;line-height:1.7;color:#9ca3af;word-break:break-word}a{color:#93c5fd}</style></head><body><main><h1>${escapeHtml(
    title,
  )}</h1><p>${escapeHtml(message)}</p>${link}</main></body></html>`;
}

const BRIDGE_SCRIPT = `<script>(function(){
  function send(u){ try { parent.postMessage({type:"portfolio-browser-navigate",url:u},"*"); } catch(e){} }
  document.addEventListener("click", function(e){
    var t = e.target;
    var a = t && t.closest ? t.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;
    var abs;
    try { abs = new URL(href, document.baseURI).href; } catch (err) { return; }
    if (!/^https?:/i.test(abs)) return;
    e.preventDefault();
    e.stopPropagation();
    send(abs);
  }, true);
  document.addEventListener("submit", function(e){ e.preventDefault(); }, true);
})();</script>`;

function injectBridge(source: string, finalUrl: string) {
  const injection = `<base href="${escapeHtml(finalUrl)}">${BRIDGE_SCRIPT}`;
  const cleaned = source.replace(
    /<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi,
    "",
  );
  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head[^>]*>/i, (match) => `${match}${injection}`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html[^>]*>/i, (match) => `${match}<head>${injection}</head>`);
  }
  return `<!doctype html><html><head><meta charset="utf-8">${injection}</head><body>${cleaned}</body></html>`;
}

export async function GET(request: Request) {
  const rawUrl = new URL(request.url).searchParams.get("url") ?? "";

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return htmlResponse(
      messagePage("Invalid address", "This is not a valid web address."),
      400,
    );
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return htmlResponse(
      messagePage("Blocked address", "Only http and https addresses can open in this window."),
      400,
    );
  }
  if (target.username || target.password) {
    return htmlResponse(
      messagePage("Blocked address", "Addresses with login details are not allowed."),
      400,
    );
  }
  if (
    BLOCKED_HOST.test(target.hostname) ||
    (isIP(target.hostname) && isPrivateAddress(target.hostname))
  ) {
    return htmlResponse(
      messagePage(
        "Blocked address",
        "Local network addresses cannot be opened here.",
        target.href,
      ),
      400,
    );
  }

  if (!isIP(target.hostname)) {
    try {
      const addresses = await lookup(target.hostname, { all: true });
      if (!addresses.length || addresses.some((entry) => isPrivateAddress(entry.address))) {
        return htmlResponse(
          messagePage(
            "Blocked address",
            "This address points to a local network and cannot be opened here.",
          ),
          400,
        );
      }
    } catch {
      return htmlResponse(
        messagePage(
          "Site not found",
          "Could not find this website. Check the address.",
          target.href,
        ),
        502,
      );
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(target, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const finalUrl = response.url || target.href;
    let isLocalTarget = false;
    try {
      const final = new URL(finalUrl);
      isLocalTarget =
        (final.protocol !== "http:" && final.protocol !== "https:") ||
        BLOCKED_HOST.test(final.hostname) ||
        final.hostname === new URL(request.url).hostname ||
        (isIP(final.hostname) !== 0 && isPrivateAddress(final.hostname));
      if (!isLocalTarget && isIP(final.hostname) === 0) {
        const addresses = await lookup(final.hostname, { all: true });
        isLocalTarget = addresses.some((entry) => isPrivateAddress(entry.address));
      }
    } catch {
      return htmlResponse(
        messagePage(
          "Site not found",
          "Could not find this website. Check the address.",
          target.href,
        ),
        502,
      );
    }
    if (isLocalTarget) {
      return htmlResponse(
        messagePage(
          "Blocked address",
          "This address points to a local network and cannot be opened here.",
          target.href,
        ),
        400,
      );
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return htmlResponse(
        messagePage(
          "Can't show this file here",
          `This link is not a web page (${contentType || "unknown type"}). Open it in a new tab instead.`,
          finalUrl,
        ),
        200,
      );
    }

    const declaredLength = Number(response.headers.get("content-length") ?? "0");
    if (declaredLength > MAX_HTML_LENGTH) {
      return htmlResponse(
        messagePage(
          "Page too large",
          "This page is too large to show in this window. Open it in a new tab instead.",
          finalUrl,
        ),
        200,
      );
    }

    const source = await readCappedText(response, MAX_HTML_LENGTH);
    if (source === null) {
      return htmlResponse(
        messagePage(
          "Page too large",
          "This page is too large to show in this window. Open it in a new tab instead.",
          finalUrl,
        ),
        200,
      );
    }
    return htmlResponse(injectBridge(source, finalUrl), 200);
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return htmlResponse(
      messagePage(
        timedOut ? "Site took too long" : "Could not load this site",
        timedOut
          ? "The site did not answer in time. Try again or open it in a new tab."
          : "The site could not be reached. Check the address or your internet connection.",
        target.href,
      ),
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}
