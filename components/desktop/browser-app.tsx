"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  ExternalLink,
  Home,
  Lock,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { isHttpUrl } from "@/components/desktop/icons";
import type { ExplorerFolder } from "@/components/desktop/explorer-app";
import { PdfViewerApp } from "@/components/desktop/pdf-viewer-app";

interface BrowserAppProps {
  url: string;
  data: PortfolioData;
  mobile?: boolean;
  onNavigate?: (url: string) => void;
  onOpenFolder?: (folder: ExplorerFolder) => void;
  onClose?: () => void;
}

type Bookmark = {
  id: string;
  title: string;
  url: string;
  host: string;
  description: string;
  tags: string[];
  source?: string;
  gradient: string;
};

const GRADIENTS = [
  "from-sky-500 to-blue-600",
  "from-amber-400 to-orange-500",
  "from-emerald-500 to-teal-600",
  "from-violet-500 to-purple-600",
  "from-rose-500 to-pink-600",
  "from-cyan-500 to-sky-600",
];

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function normalizeAddress(value: string) {
  const clean = value.trim();
  if (!clean) return "";
  if (clean.startsWith("/")) return clean;
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(clean)) return `https://${clean}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(clean)}`;
}

type Suggestion = {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  external?: boolean;
};

function faviconUrl(host: string) {
  if (host === "github.com") return "https://github.githubassets.com/favicons/favicon.png";
  return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`;
}

function BookmarkIcon({ bookmark }: { bookmark: Bookmark }) {
  const [failed, setFailed] = useState(false);
  const local = bookmark.host === "local";
  if (local || failed) {
    return (
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-bold text-white shadow ${bookmark.gradient}`}
      >
        {bookmark.title.trim().charAt(0).toUpperCase() || "P"}
      </span>
    );
  }
  if (failed) {
    return (
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-bold text-white shadow ${bookmark.gradient}`}
      >
        {bookmark.title.trim().charAt(0).toUpperCase() || "P"}
      </span>
    );
  }
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm">
      <span
        aria-hidden="true"
        className={`absolute inset-0 grid place-items-center bg-gradient-to-br text-sm font-bold text-white ${bookmark.gradient}`}
      >
        {bookmark.title.trim().charAt(0).toUpperCase() || "P"}
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        className="relative h-5 w-5 object-contain"
        onError={() => setFailed(true)}
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth < 16) setFailed(true);
        }}
        src={faviconUrl(bookmark.host)}
      />
    </span>
  );
}

export function BrowserApp({ url, data, mobile, onNavigate, onClose }: BrowserAppProps) {
  const [target, setTarget] = useState(url);
  const [address, setAddress] = useState(url);
  const [addressError, setAddressError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [history, setHistory] = useState<string[]>([url]);
  const [index, setIndex] = useState(0);
  const [frameKey, setFrameKey] = useState(0);
  const [loading, setLoading] = useState(Boolean(url));
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastSent = useRef(url);

  useEffect(() => {
    if (!target) setSearchOpen(false);
  }, [target]);

  const { topItems, projectBookmarks, bookmarks } = useMemo(() => {
    const all = [...data.projects.featured, ...data.projects.additional];
    const top: Bookmark[] = [];
    top.push({
      id: "cv-web",
      title: "CV",
      url: "/cv",
      host: "local",
      description: `Curriculum vitae of ${data.profile.name} as a web page.`,
      tags: ["cv"],
      gradient: "from-red-500 to-rose-700",
    });
    const resumeUrl = data.profile.resumeUrl?.trim() ?? "";
    if (resumeUrl && (resumeUrl.startsWith("/") || isHttpUrl(resumeUrl))) {
      top.push({
        id: "cv-pdf",
        title: "CV (PDF)",
        url: resumeUrl,
        host: resumeUrl.startsWith("/") ? "local" : hostOf(resumeUrl),
        description: `${data.profile.name} — curriculum vitae (PDF).`,
        tags: ["cv", "pdf"],
        gradient: "from-red-500 to-rose-700",
      });
    }
    const linkedGithub = data.profile.socialLinks.find(
      (s) => /github/i.test(s.platform) || /github\.com/i.test(s.url),
    )?.url;
    let githubUrl = isHttpUrl(linkedGithub ?? "") ? linkedGithub!.trim() : "";
    if (!githubUrl) {
      for (const project of all) {
        const source = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
        const match = source.match(/^https?:\/\/github\.com\/([^/?#]+)/i);
        if (match) {
          githubUrl = `https://github.com/${match[1]}`;
          break;
        }
      }
    }
    if (githubUrl) {
      top.push({
        id: "github-profile",
        title: "GitHub",
        url: githubUrl,
        host: hostOf(githubUrl),
        description: `GitHub profile of ${data.profile.name}.`,
        tags: ["github", "code"],
        gradient: "from-slate-700 to-slate-900",
      });
    }
    const projects: Bookmark[] = [];
    all.forEach((project, i) => {
      const view = isHttpUrl(project.links.view) ? project.links.view.trim() : "";
      const source = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
      const primary = view || source;
      if (!primary) return;
      projects.push({
        id: `bookmark-${i}`,
        title: project.title,
        url: primary,
        host: hostOf(primary),
        description: project.description || project.longDescription,
        tags: project.skills.slice(0, 3),
        source: view && source ? source : undefined,
        gradient: GRADIENTS[i % GRADIENTS.length],
      });
    });
    return { topItems: top, projectBookmarks: projects, bookmarks: [...top, ...projects] };
  }, [data]);

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const pages: Suggestion[] = [
      { id: "page-cv", title: "CV — full profile", subtitle: "Web CV", url: "/cv" },
      { id: "page-about", title: "About me", subtitle: "CV · Summary", url: "/cv#summary" },
      { id: "page-experience", title: "Experience", subtitle: "CV · Work history", url: "/cv#experience" },
      { id: "page-education", title: "Education", subtitle: "CV · Studies", url: "/cv#education" },
      { id: "page-skills", title: "Skills", subtitle: "CV · Technologies", url: "/cv#skills" },
      { id: "page-projects", title: "Projects", subtitle: "CV · Portfolio", url: "/cv#projects" },
      { id: "page-contact", title: "Contact", subtitle: "CV · Email, phone, location", url: "/cv#contact" },
    ];
    const all: Suggestion[] = [
      ...bookmarks.map((b) => ({
        id: `bm-${b.id}`,
        title: b.title,
        subtitle: b.host === "local" ? "Local page" : b.host,
        url: b.url,
        external: !b.url.startsWith("/"),
      })),
      ...pages,
      ...data.skills.categories.flatMap((c) =>
        c.skills.map((s) => ({
          id: `skill-${c.title}-${s.name}`,
          title: s.name,
          subtitle: `Skill · ${c.title}`,
          url: "/cv#skills",
        })),
      ),
      ...data.experience.work
        .filter((w) => w.role.trim())
        .map((w, i) => ({
          id: `work-${i}`,
          title: w.role,
          subtitle: w.company ? `Experience · ${w.company}` : "Experience",
          url: "/cv#experience",
        })),
    ];
    const matches = all.filter((s) => `${s.title} ${s.subtitle}`.toLowerCase().includes(q));
    matches.sort(
      (a, b) =>
        Number(b.title.toLowerCase().startsWith(q)) - Number(a.title.toLowerCase().startsWith(q)),
    );
    const out = matches.slice(0, 6);
    const raw = query.trim();
    if (/^https?:\/\//i.test(raw) || /^[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(raw)) {
      const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      out.unshift({ id: "open-url", title: `Open ${url}`, subtitle: "Address", url, external: true });
    }
    out.push({
      id: "search-ddg",
      title: `Search DuckDuckGo for “${raw}”`,
      subtitle: "duckduckgo.com",
      url: `https://duckduckgo.com/?q=${encodeURIComponent(raw)}`,
      external: true,
    });
    return out;
  }, [bookmarks, data, query]);

  const submitHomeSearch = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setQuery("");
    setActive(-1);
    go(clean);
  };

  useEffect(() => {
    if (url === lastSent.current) return;
    lastSent.current = url;
    setTarget(url);
    setAddress(url);
    setAddressError("");
    setHistory([url]);
    setIndex(0);
    setLoading(Boolean(url));
    setFrameKey((key) => key + 1);
  }, [url]);

  const go = useCallback(
    (next: string) => {
      const clean = next === "" ? "" : normalizeAddress(next);
      if (clean === null) {
        setAddressError("Enter a full address, like example.com");
        return;
      }
      setAddressError("");
      setSearchOpen(false);
      lastSent.current = clean;
      setTarget(clean);
      setAddress(clean);
      setLoading(Boolean(clean));
      if (clean) setFrameKey((key) => key + 1);
      setHistory((prev) => [...prev.slice(0, index + 1), clean]);
      setIndex(index + 1);
      onNavigate?.(clean);
    },
    [index, onNavigate],
  );

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const payload = event.data as { type?: string; url?: string } | null;
      if (payload?.type === "portfolio-browser-navigate" && typeof payload.url === "string") {
        go(payload.url);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [go]);

  const goBack = () => {
    if (index <= 0) return;
    const nextIndex = index - 1;
    const next = history[nextIndex];
    if (next === undefined) return;
    setIndex(nextIndex);
    lastSent.current = next;
    setTarget(next);
    setAddress(next);
    setAddressError("");
    setLoading(Boolean(next));
    if (next) setFrameKey((key) => key + 1);
    onNavigate?.(next);
  };

  const goForward = () => {
    if (index >= history.length - 1) return;
    const nextIndex = index + 1;
    const next = history[nextIndex];
    if (next === undefined) return;
    setIndex(nextIndex);
    lastSent.current = next;
    setTarget(next);
    setAddress(next);
    setAddressError("");
    setLoading(Boolean(next));
    if (next) setFrameKey((key) => key + 1);
    onNavigate?.(next);
  };

  const reload = () => {
    if (!target) return;
    setLoading(true);
    setFrameKey((key) => key + 1);
  };

  const source = target
    ? target.startsWith("/")
      ? target
      : `/api/browse?url=${encodeURIComponent(target)}`
    : "";

  const pdfTarget = target ? /\.pdf($|\?)/i.test(target) : false;
  const isLocal = target.startsWith("/");
  const sandbox = isLocal
    ? "allow-scripts allow-forms allow-popups allow-downloads allow-same-origin"
    : "allow-scripts allow-forms allow-popups allow-downloads";

  const backBtn = (extra = "", size = "h-8 w-8") => (
    <button
      aria-label="Back"
      className={`grid ${size} shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 ${extra}`}
      disabled={index <= 0}
      onClick={goBack}
      type="button"
    >
      <ArrowLeft className="h-4 w-4" />
    </button>
  );

  const forwardBtn = (extra = "", size = "h-8 w-8") => (
    <button
      aria-label="Forward"
      className={`grid ${size} shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 ${extra}`}
      disabled={index >= history.length - 1}
      onClick={goForward}
      type="button"
    >
      <ArrowRight className="h-4 w-4" />
    </button>
  );

  const reloadBtn = (extra = "") => (
    <button
      aria-label="Reload page"
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 ${extra}`}
      disabled={!target}
      onClick={reload}
      type="button"
    >
      <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
    </button>
  );

  const homeBtn = (extra = "", size = "h-8 w-8") => (
    <button
      aria-label="Home page"
      className={`grid ${size} shrink-0 place-items-center rounded-full transition-colors ${
        target
          ? "text-muted-foreground hover:bg-muted hover:text-foreground"
          : "bg-primary/10 text-primary"
      } ${extra}`}
      onClick={() => {
        if (!target) return;
        go("");
      }}
      title="Home"
      type="button"
    >
      <Home className="h-4 w-4" />
    </button>
  );

  const addressForm = (inputClass: string, autoFocus = false) => (
    <form
      className="flex min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        go(address);
      }}
    >
      <div
        className={`flex min-w-0 flex-1 items-center gap-2 rounded-full border bg-background/80 px-3 focus-within:ring-2 focus-within:ring-primary/30 ${inputClass}`}
      >
        <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        <input
          aria-label="Address"
          autoCapitalize="off"
          autoComplete="off"
          autoFocus={autoFocus}
          className="min-w-0 flex-1 bg-transparent text-center text-xs text-foreground outline-none placeholder:text-muted-foreground md:text-[12px]"
          onChange={(event) => {
            setAddress(event.target.value);
            setAddressError("");
          }}
          placeholder="Search or enter address"
          spellCheck={false}
          value={address}
        />
      </div>
    </form>
  );

  const renderTile = (bookmark: Bookmark) => (
    <div className="group relative w-[88px] sm:w-[104px]" key={bookmark.id}>
      <button
        aria-label={`Open ${bookmark.title}`}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border border-white/50 bg-white/45 p-3 text-center shadow-[0_8px_24px_rgba(15,23,42,0.07)] backdrop-blur-xl transition-all hover:border-white/80 hover:bg-white/75 hover:shadow-[0_10px_28px_rgba(15,23,42,0.12)] focus:border-white/80 focus:bg-white/75 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
        onClick={() => go(bookmark.url)}
        type="button"
      >
        <BookmarkIcon bookmark={bookmark} />
        <span className="line-clamp-2 w-full text-[11px] font-medium leading-tight">
          {bookmark.title}
        </span>
      </button>
      {/* Hover details */}
      <div className="pointer-events-none absolute left-1/2 top-[calc(100%+2px)] z-40 hidden w-52 -translate-x-1/2 rounded-xl border border-white/60 bg-white/85 p-3 text-left shadow-xl backdrop-blur-xl group-hover:block group-focus-within:block dark:border-white/10 dark:bg-slate-900/85">
        <p className="truncate text-xs font-semibold">{bookmark.title}</p>
        <p className="truncate font-mono text-[10px] text-sky-600 dark:text-sky-400">
          {bookmark.host === "local" ? "local page" : bookmark.host}
        </p>
        <p className="mt-1.5 line-clamp-3 text-[11px] leading-4 text-muted-foreground">
          {bookmark.description}
        </p>
        {bookmark.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {bookmark.tags.map((tag) => (
              <span
                className="rounded-full bg-muted/80 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                key={tag}
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-gradient-to-br from-sky-100 via-indigo-50 to-rose-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
      {/* Desktop Safari toolbar */}
      <div
        className={`${mobile ? "hidden" : "hidden md:flex"} shrink-0 items-center gap-1.5 border-b border-white/50 bg-white/55 px-3 py-2 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/50`}
      >
        {backBtn()}
        {forwardBtn()}
        <div className="mx-auto flex min-w-0 flex-1 justify-center px-2">
          <div className="w-full max-w-xl">{addressForm("py-1.5")}</div>
        </div>
        {reloadBtn()}
        {homeBtn()}
        <button
          aria-label="Open in new tab"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={() => {
            if (target) window.open(target, "_blank", "noopener,noreferrer");
          }}
          title="New tab"
          type="button"
        >
          <ExternalLink className="h-4 w-4" />
        </button>
      </div>

      {addressError && (
        <p className="shrink-0 border-b bg-rose-500/10 px-3 py-1 text-[11px] text-rose-600 dark:text-rose-400" role="alert">
          {addressError}
        </p>
      )}

      {target ? (
        pdfTarget ? (
          <div className="min-h-0 flex-1">
            <PdfViewerApp
              data={data}
              fileUrl={target}
              fileName={target.split("/").pop() || "document.pdf"}
              inBrowser
              mobile={mobile}
              resumeHref={data.profile.resumeUrl?.trim() ?? ""}
            />
          </div>
        ) : (
          <div className="relative min-h-0 flex-1 bg-white">
            {loading && (
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-primary/20">
                <div className="h-full w-1/3 animate-pulse bg-primary" />
              </div>
            )}
            <iframe
              className="h-full w-full border-0 bg-white"
              key={frameKey}
              onLoad={() => setLoading(false)}
              ref={iframeRef}
              referrerPolicy="no-referrer"
              sandbox={sandbox}
              src={source}
              title={`Browser: ${target}`}
            />
          </div>
        )
      ) : (
        <div className="relative min-h-0 flex-1 overflow-y-auto p-4 sm:p-8">
          {/* Frosted glass backdrop */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(56,189,248,0.35),transparent_45%),radial-gradient(circle_at_85%_10%,rgba(244,114,182,0.28),transparent_45%),radial-gradient(circle_at_50%_100%,rgba(129,140,248,0.3),transparent_55%)]" />
          <div className="relative mx-auto flex max-w-2xl flex-col items-center rounded-3xl border border-white/60 bg-white/40 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.1)] backdrop-blur-2xl sm:p-6 dark:border-white/10 dark:bg-white/5">
            {/* Homepage brand */}
            <div className="flex flex-col items-center text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-lg">
                <Compass aria-hidden="true" className="h-6 w-6" />
              </span>
              <h2 className="mt-3 text-xl font-bold tracking-tight">Gen Browser</h2>
              <p className="text-xs text-muted-foreground">
                Search my data or the web.
              </p>
            </div>

            {/* Search with suggestions */}
            <div className="relative mt-5 w-full max-w-xl">
              <form
                className="flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-4 py-2.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl focus-within:ring-2 focus-within:ring-primary/30 dark:border-white/10 dark:bg-white/10"
                onSubmit={(event) => {
                  event.preventDefault();
                  const picked = active >= 0 ? suggestions[active] : undefined;
                  if (picked) {
                    setQuery("");
                    setActive(-1);
                    go(picked.url);
                  } else {
                    submitHomeSearch(query);
                  }
                }}
              >
                <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  aria-label="Search"
                  aria-autocomplete="list"
                  autoCapitalize="off"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(-1);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" && suggestions.length > 0) {
                      event.preventDefault();
                      setActive((value) => (value + 1) % suggestions.length);
                    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
                      event.preventDefault();
                      setActive((value) => (value <= 0 ? suggestions.length - 1 : value - 1));
                    } else if (event.key === "Escape") {
                      setQuery("");
                      setActive(-1);
                    }
                  }}
                  placeholder="Search or type a web address"
                  spellCheck={false}
                  value={query}
                />
              </form>

              {suggestions.length > 0 && (
                <ul
                  className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-2xl border border-white/60 bg-white/80 p-1 shadow-xl backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/80"
                  role="listbox"
                >
                  {suggestions.map((item, i) => (
                    <li key={item.id} role="option" aria-selected={i === active}>
                      <button
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                          i === active ? "bg-muted" : "hover:bg-muted/70"
                        }`}
                        onClick={() => {
                          setQuery("");
                          setActive(-1);
                          go(item.url);
                        }}
                        onMouseEnter={() => setActive(i)}
                        type="button"
                      >
                        {item.external ? (
                          <Compass aria-hidden="true" className="h-4 w-4 shrink-0 text-sky-500" />
                        ) : (
                          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{item.title}</span>
                          <span className="block truncate font-mono text-[10px] text-muted-foreground">
                            {item.subtitle}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Top shortcuts: CV and GitHub */}
            {topItems.length > 0 && (
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {topItems.map(renderTile)}
              </div>
            )}

            {/* Project shortcuts */}
            <div className="mt-7 flex w-full flex-col items-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Projects
              </p>
              {projectBookmarks.length === 0 ? (
                <div className="mt-3 w-full rounded-2xl border border-white/60 bg-white/45 p-6 text-center backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs font-medium">No project links yet</p>
                  <p className="mx-auto mt-1 max-w-xs text-[11px] leading-5 text-muted-foreground">
                    Add web links to your projects in admin. They show up here.
                  </p>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  {projectBookmarks.map(renderTile)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile minimal bottom toolbar */}
      <div
        className={`${mobile ? "flex" : "md:hidden"} shrink-0 border-t border-white/50 bg-white/65 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/60`}
      >
        {searchOpen && (
          <div className="px-3 pt-2">
            {addressForm("py-2 bg-white/50 dark:bg-white/10")}
          </div>
        )}
        <div className="flex items-center justify-around px-2 py-1.5">
          {backBtn("", "h-10 w-10")}
          {forwardBtn("", "h-10 w-10")}
          {homeBtn("", "h-10 w-10")}
          {target && (
            <button
              aria-expanded={searchOpen}
              aria-label={searchOpen ? "Close search" : "Search or enter address"}
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${
                searchOpen
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              onClick={() => setSearchOpen((open) => !open)}
              title="Search"
              type="button"
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          )}
          {onClose && (
            <button
              aria-label="Close browser"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              onClick={onClose}
              title="Close"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}