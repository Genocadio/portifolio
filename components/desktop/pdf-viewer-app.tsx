"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  Download,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Link2,
  Upload,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { Button } from "@/components/ui/button";

interface PdfViewerAppProps {
  data: PortfolioData;
  resumeHref: string;
  fileUrl?: string;
  fileName?: string;
  inBrowser?: boolean;
  mobile?: boolean;
  onTitleChange?: (name: string) => void;
}

type PdfRecent = {
  id: string;
  name: string;
  url: string;
  source: "upload" | "url" | "browser";
  addedAt: number;
};

type ActiveFile = { url: string; name: string };

const RECENTS_KEY = "portfolio-pdf-recents";
const MAX_RECENTS = 8;
// Blob URLs do not survive a reload, so uploaded files stay in memory for this session only.
const sessionBlobs: PdfRecent[] = [];

function readStoredRecents(): PdfRecent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Partial<PdfRecent>[])
      .filter(
        (item): item is PdfRecent =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          typeof item.url === "string" &&
          typeof item.addedAt === "number" &&
          !item.url.startsWith("blob:"),
      )
      .slice(0, MAX_RECENTS);
  } catch {
    return [];
  }
}

function writeStoredRecents(list: PdfRecent[]) {
  try {
    window.localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify(list.filter((item) => !item.url.startsWith("blob:")).slice(0, MAX_RECENTS)),
    );
  } catch {
    // Ignore storage errors (private mode, quota).
  }
}

function allRecents(): PdfRecent[] {
  const merged = [...sessionBlobs, ...readStoredRecents()];
  merged.sort((a, b) => b.addedAt - a.addedAt);
  return merged.slice(0, MAX_RECENTS);
}

function addRecent(entry: PdfRecent) {
  if (entry.url.startsWith("blob:")) {
    const index = sessionBlobs.findIndex((item) => item.id === entry.id);
    if (index >= 0) sessionBlobs.splice(index, 1);
    sessionBlobs.unshift(entry);
    sessionBlobs.splice(MAX_RECENTS);
    return;
  }
  const stored = readStoredRecents().filter((item) => item.url !== entry.url);
  stored.unshift(entry);
  writeStoredRecents(stored);
}

function revokeBlobUrl(url: string) {
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore revoke errors.
  }
}

// Blob URLs of files open in a viewer. A blob that was removed from recents
// stays alive while a viewer shows it, then is revoked shortly after it closes.
const openBlobCounts = new Map<string, number>();
const pendingBlobRevokes = new Map<string, number>();

function retainOpenBlob(url: string) {
  if (!url.startsWith("blob:")) return;
  const pending = pendingBlobRevokes.get(url);
  if (pending !== undefined) {
    window.clearTimeout(pending);
    pendingBlobRevokes.delete(url);
  }
  openBlobCounts.set(url, (openBlobCounts.get(url) ?? 0) + 1);
}

function releaseOpenBlob(url: string) {
  if (!url.startsWith("blob:")) return;
  const count = (openBlobCounts.get(url) ?? 0) - 1;
  if (count > 0) {
    openBlobCounts.set(url, count);
    return;
  }
  openBlobCounts.delete(url);
  if (sessionBlobs.some((item) => item.url === url)) return;
  // Small delay so a quick remount (for example in development) keeps the blob.
  const timer = window.setTimeout(() => {
    pendingBlobRevokes.delete(url);
    if ((openBlobCounts.get(url) ?? 0) > 0) return;
    if (sessionBlobs.some((item) => item.url === url)) return;
    revokeBlobUrl(url);
  }, 300);
  pendingBlobRevokes.set(url, timer);
}

// keepUrl is the blob URL of the file still open in the viewer. Do not revoke it yet.
function removeRecentEntry(entry: PdfRecent, keepUrl = "") {
  if (entry.url.startsWith("blob:")) {
    const index = sessionBlobs.findIndex((item) => item.id === entry.id);
    if (index >= 0) sessionBlobs.splice(index, 1);
    if (entry.url !== keepUrl) revokeBlobUrl(entry.url);
    return;
  }
  writeStoredRecents(readStoredRecents().filter((item) => item.url !== entry.url));
}

function clearAllRecents(keepUrl = "") {
  for (const entry of sessionBlobs) {
    if (entry.url !== keepUrl) revokeBlobUrl(entry.url);
  }
  sessionBlobs.splice(0);
  writeStoredRecents([]);
}

function fileLabel(value: string, fallback = "cv.pdf") {
  const clean = value.trim();
  if (!clean) return fallback;
  if (clean.startsWith("blob:") || clean.startsWith("data:")) return fallback;
  try {
    const parsed = new URL(clean, "http://local");
    const last = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
    return decodeURIComponent(last).trim() || fallback;
  } catch {
    const last = clean.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "";
    try {
      return decodeURIComponent(last).trim() || fallback;
    } catch {
      return last.trim() || fallback;
    }
  }
}

function kindOf(name: string, url: string) {
  const sources = [name.toLowerCase(), url.toLowerCase()];
  const matches = (pattern: RegExp) => sources.some((value) => pattern.test(value));
  if (matches(/\.pdf($|[?#])/) || matches(/application\/pdf/)) return "pdf";
  if (matches(/\.(png|jpe?g|gif|webp|svg|bmp|avif)($|[?#])/)) return "image";
  if (matches(/\.(mp4|webm|ogg|mov|m4v|avi)($|[?#])/)) return "video";
  return "other";
}

function recentTone(kind: string) {
  if (kind === "image") return "from-sky-500 to-blue-600";
  if (kind === "video") return "from-violet-500 to-purple-700";
  return "from-red-500 to-rose-700";
}

function recentDetail(entry: PdfRecent) {
  if (entry.source === "upload") return "Uploaded from this device";
  if (entry.source === "browser") return "Opened in the browser";
  try {
    return new URL(entry.url, "http://local").host || "Link";
  } catch {
    return "Link";
  }
}

function RecentRow({
  name,
  detail,
  url,
  onOpen,
  onRemove,
}: {
  name: string;
  detail: string;
  url: string;
  onOpen: () => void;
  onRemove?: () => void;
}) {
  const kind = kindOf(name, url);
  return (
    <div className="flex items-center gap-1 rounded-xl border bg-background/70 pr-1.5 transition-colors hover:bg-background">
      <button
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        onClick={onOpen}
        type="button"
      >
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white shadow-sm ${recentTone(kind)}`}
        >
          {kind === "image" ? (
            <ImageIcon aria-hidden="true" className="h-3.5 w-3.5" />
          ) : kind === "video" ? (
            <Video aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-xs font-medium">{name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{detail}</span>
        </span>
      </button>
      {onRemove && (
        <button
          aria-label={`Remove ${name} from recents`}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={onRemove}
          type="button"
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function PdfPageCanvas({
  doc,
  pageNumber,
  zoom,
}: {
  doc: PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 2);
  const [aspect, setAspect] = useState(1.414);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const run = async () => {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        setAspect(base.height / base.width);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: (zoom / 100) * dpr });
        // Render on a private canvas so a new zoom or Strict Mode remount
        // never conflicts with a render that is still cancelling.
        const buffer = document.createElement("canvas");
        buffer.width = Math.max(1, Math.floor(viewport.width));
        buffer.height = Math.max(1, Math.floor(viewport.height));
        const task = page.render({ canvas: buffer, viewport });
        renderTask = task;
        await task.promise;
        if (cancelled) return;
        const target = canvasRef.current;
        if (!target) return;
        target.width = buffer.width;
        target.height = buffer.height;
        const context = target.getContext("2d");
        if (!context) return;
        context.drawImage(buffer, 0, 0);
      } catch {
        // Ignore cancellation and render errors for a single page.
      }
    };
    void run();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // Ignore cancel errors.
      }
    };
  }, [doc, pageNumber, visible, zoom]);

  return (
    <div
      className="overflow-hidden rounded-sm bg-white shadow-[0_6px_20px_rgba(15,23,42,0.18)]"
      ref={wrapRef}
      style={{ width: `${zoom}%`, maxWidth: zoom > 100 ? "none" : "100%" }}
    >
      <canvas
        className="block h-auto w-full"
        ref={canvasRef}
        style={{ aspectRatio: `1 / ${aspect}` }}
      />
    </div>
  );
}

function PdfDocumentView({ url, zoom }: { url: string; zoom: number }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { destroy: () => Promise<void> } | null = null;
    setDoc(null);
    setNumPages(0);
    setError("");
    setProgress(0);
    setLoading(true);

    const load = async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "../../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const task = pdfjs.getDocument({ url });
        loadingTask = task;
        task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (!cancelled && total > 0) {
            setProgress(Math.min(100, Math.round((loaded / total) * 100)));
          }
        };
        const loaded = await task.promise;
        if (cancelled) {
          void task.destroy();
          return;
        }
        setDoc(loaded);
        setNumPages(loaded.numPages);
      } catch {
        if (!cancelled) setError("Could not load this PDF. Try Open, Download, or Retry.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();

    return () => {
      cancelled = true;
      if (loadingTask) {
        try {
          void loadingTask.destroy();
        } catch {
          // Ignore destroy errors.
        }
      }
    };
  }, [url, attempt]);

  if (loading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
        <span>Loading PDF{progress > 0 ? `… ${progress}%` : "..."}</span>
        {progress > 0 && (
          <span className="h-1 w-36 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <span
              className="block h-full rounded-full bg-red-500 transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </span>
        )}
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <FileText aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
        <p className="max-w-xs text-xs leading-5 text-muted-foreground">
          {error || "Could not load this PDF. Try Open, Download, or Retry."}
        </p>
        <Button
          onClick={() => setAttempt((value) => value + 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-3 sm:p-5">
      <div className="mx-auto flex w-fit min-w-0 flex-col items-center gap-3">
        {Array.from({ length: numPages }, (_, index) => (
          <PdfPageCanvas
            doc={doc}
            key={index + 1}
            pageNumber={index + 1}
            zoom={zoom}
          />
        ))}
      </div>
    </div>
  );
}

export function PdfViewerApp({
  resumeHref,
  fileUrl,
  fileName,
  inBrowser,
  mobile,
  onTitleChange,
}: PdfViewerAppProps) {
  const [active, setActive] = useState<ActiveFile | null>(() =>
    fileUrl
      ? {
          url: fileUrl,
          name: fileName
            ? fileLabel(fileName, "document.pdf")
            : fileLabel(fileUrl, "document.pdf"),
        }
      : null,
  );
  const [recents, setRecents] = useState<PdfRecent[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState("");
  const [zoom, setZoom] = useState(100);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef(active?.url ?? "");

  useEffect(() => {
    const url = active?.url ?? "";
    activeRef.current = url;
    retainOpenBlob(url);
    return () => releaseOpenBlob(url);
  }, [active?.url]);

  useEffect(() => {
    setRecents(allRecents());
  }, []);

  useEffect(() => {
    if (!fileUrl) return;
    const name = fileName
      ? fileLabel(fileName, "document.pdf")
      : fileLabel(fileUrl, "document.pdf");
    addRecent({ id: fileUrl, name, url: fileUrl, source: "browser", addedAt: Date.now() });
    setRecents(allRecents());
    setActive({ url: fileUrl, name });
    setZoom(100);
  }, [fileUrl, fileName]);

  useEffect(() => {
    onTitleChange?.(active?.name ?? "");
  }, [active?.name, onTitleChange]);

  const activeUrl = active?.url ?? "";
  const displayName = active?.name ?? "";
  const kind = active ? kindOf(active.name, active.url) : "other";
  const isBlob = activeUrl.startsWith("blob:");

  const openFile = (url: string, name: string) => {
    activeRef.current = url;
    setActive({ url, name });
    setZoom(100);
  };

  const openRecent = (entry: PdfRecent) => {
    addRecent({ ...entry, addedAt: Date.now() });
    setRecents(allRecents());
    openFile(entry.url, entry.name);
  };

  const removeEntry = (entry: PdfRecent) => {
    removeRecentEntry(entry, active?.url ?? "");
    setRecents(allRecents());
  };

  const clearRecents = () => {
    clearAllRecents(active?.url ?? "");
    setRecents([]);
  };

  const goHome = () => {
    activeRef.current = "";
    setActive(null);
    setZoom(100);
    setUrlError("");
    setRecents(allRecents());
  };

  const onPickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    addRecent({
      id: `upload:${Date.now()}:${file.name}`,
      name: file.name,
      url,
      source: "upload",
      addedAt: Date.now(),
    });
    setRecents(allRecents());
    openFile(url, file.name);
  };

  const openFromUrl = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = urlInput.trim();
    if (!raw) return;
    const valid =
      /^https?:\/\//i.test(raw) ||
      raw.startsWith("/") ||
      raw.startsWith("blob:") ||
      raw.startsWith("data:");
    if (!valid) {
      setUrlError("Enter a full link that starts with http:// or https://");
      return;
    }
    const name = fileLabel(raw, "document.pdf");
    addRecent({ id: raw, name, url: raw, source: "url", addedAt: Date.now() });
    setRecents(allRecents());
    setUrlInput("");
    setUrlError("");
    openFile(raw, name);
  };

  const fileInput = (
    <input
      accept=".pdf,image/*,video/*"
      className="hidden"
      onChange={onPickFile}
      ref={inputRef}
      type="file"
    />
  );

  if (!active) {
    return (
      <div className="h-full overflow-y-auto bg-muted/40">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 text-white shadow-lg">
              <FileText aria-hidden="true" className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight">PDF viewer</h1>
              <p className="text-xs leading-5 text-muted-foreground">
                Pick a recent file, upload from your device, or paste a link.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-background/70 p-4 text-left transition-colors hover:border-primary/50 hover:bg-background"
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Upload aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Upload a file</span>
                <span className="block text-[11px] leading-4 text-muted-foreground">
                  Open your own PDF, image, or video from this device.
                </span>
              </span>
            </button>

            <form
              className="flex flex-col justify-center gap-1.5 rounded-2xl border bg-background/70 p-4"
              onSubmit={openFromUrl}
            >
              <label className="text-sm font-semibold" htmlFor="pdf-url-input">
                Open from a link
              </label>
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border bg-background px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/30">
                  <Link2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <input
                    autoCapitalize="off"
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                    id="pdf-url-input"
                    onChange={(event) => {
                      setUrlInput(event.target.value);
                      setUrlError("");
                    }}
                    placeholder="https://example.com/file.pdf"
                    spellCheck={false}
                    value={urlInput}
                  />
                </div>
                <Button disabled={!urlInput.trim()} size="sm" type="submit">
                  Open
                </Button>
              </div>
              {urlError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400" role="alert">
                  {urlError}
                </p>
              )}
            </form>
          </div>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                <History aria-hidden="true" className="h-3.5 w-3.5" />
                Recents
              </h2>
              {recents.length > 0 && (
                <button
                  className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                  onClick={clearRecents}
                  type="button"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {resumeHref && (
                <RecentRow
                  detail="My CV · curriculum vitae"
                  name="cv.pdf"
                  onOpen={() => openFile(resumeHref, "cv.pdf")}
                  url={resumeHref}
                />
              )}
              {recents.map((entry) => (
                <RecentRow
                  detail={recentDetail(entry)}
                  key={entry.id}
                  name={entry.name}
                  onOpen={() => openRecent(entry)}
                  onRemove={() => removeEntry(entry)}
                  url={entry.url}
                />
              ))}
              {!resumeHref && recents.length === 0 && (
                <p className="rounded-2xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                  No recent files yet. Upload a file or paste a link to start.
                </p>
              )}
            </div>
          </section>
        </div>
        {fileInput}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-muted/40">
      <div
        className={`${mobile ? "hidden" : "hidden sm:flex"} shrink-0 items-center gap-2 border-b bg-muted px-3 py-1.5`}
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-red-500 to-rose-700 text-white shadow">
          {kind === "image" ? (
            <ImageIcon aria-hidden="true" className="h-3.5 w-3.5" />
          ) : kind === "video" ? (
            <Video aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium">
          {displayName}
        </span>
        {kind === "pdf" && (
          <>
            <button
              aria-label="Zoom out"
              className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-30"
              disabled={zoom <= 50}
              onClick={() => setZoom((value) => Math.max(50, value - 25))}
              type="button"
            >
              <ZoomOut aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center font-mono text-[10px] text-muted-foreground">
              {zoom}%
            </span>
            <button
              aria-label="Zoom in"
              className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-30"
              disabled={zoom >= 200}
              onClick={() => setZoom((value) => Math.min(200, value + 25))}
              type="button"
            >
              <ZoomIn aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
          </>
        )}
        <Button
          className="h-7 px-2"
          onClick={() => inputRef.current?.click()}
          size="sm"
          type="button"
          variant="ghost"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Upload</span>
        </Button>
        {!inBrowser && (
          <Button
            className="h-7 px-2"
            onClick={goHome}
            size="sm"
            title="Recents"
            type="button"
            variant="ghost"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Recents</span>
          </Button>
        )}
        <Button asChild className="h-7 px-2" size="sm" variant="ghost">
          <a href={activeUrl} rel="noopener noreferrer" target="_blank">
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Open</span>
          </a>
        </Button>
        {!isBlob && (
          <Button asChild className="h-7 px-2" size="sm" variant="outline">
            <a download={displayName} href={activeUrl}>
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>
          </Button>
        )}
        {fileInput}
      </div>

      <div className="min-h-0 flex-1 bg-zinc-200 dark:bg-zinc-800">
        {kind === "pdf" ? (
          <PdfDocumentView url={activeUrl} zoom={zoom} />
        ) : kind === "image" ? (
          <div className="flex h-full items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={displayName}
              className="max-h-full max-w-full object-contain"
              src={activeUrl}
            />
          </div>
        ) : kind === "video" ? (
          <div className="flex h-full items-center justify-center bg-black">
            <video
              className="max-h-full max-w-full"
              controls
              src={activeUrl}
            />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <FileText aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
            <p className="max-w-xs text-xs leading-5 text-muted-foreground">
              This file type cannot be previewed here. Use Open or Download.
            </p>
          </div>
        )}
      </div>

      {/* Mobile bottom toolbar */}
      {!inBrowser && (
        <div
          className={`${mobile ? "flex" : "flex sm:hidden"} shrink-0 items-center justify-around border-t border-white/50 bg-white/65 px-2 py-1.5 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/60`}
        >
          {kind === "pdf" && (
            <>
              <button
                aria-label="Zoom out"
                className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                disabled={zoom <= 50}
                onClick={() => setZoom((value) => Math.max(50, value - 25))}
                type="button"
              >
                <ZoomOut aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-mono text-[10px] text-muted-foreground">
                {zoom}%
              </span>
              <button
                aria-label="Zoom in"
                className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
                disabled={zoom >= 200}
                onClick={() => setZoom((value) => Math.min(200, value + 25))}
                type="button"
              >
                <ZoomIn aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            aria-label="Upload file"
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={() => inputRef.current?.click()}
            title="Upload"
            type="button"
          >
            <Upload aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            aria-label="Recents"
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onClick={goHome}
            title="Recents"
            type="button"
          >
            <History aria-hidden="true" className="h-4 w-4" />
          </button>
          <a
            aria-label="Open in new tab"
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            href={activeUrl}
            rel="noopener noreferrer"
            target="_blank"
            title="Open"
          >
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
          {!isBlob && (
            <a
              aria-label="Download"
              className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              download={displayName}
              href={activeUrl}
              title="Download"
            >
              <Download aria-hidden="true" className="h-4 w-4" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
