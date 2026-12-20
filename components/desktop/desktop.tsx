"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTheme } from "next-themes";
import {
  Bot,
  Check,
  Compass,
  FolderOpen,
  Mail,
  Moon,
  RefreshCw,
  Sun,
  Terminal,
  User,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { AppIcon, isHttpUrl, type AppIconName } from "@/components/desktop/icons";
import { AppErrorBoundary } from "@/components/desktop/app-error-boundary";
import { Menubar } from "@/components/desktop/menubar";
import {
  DesktopWindow,
  viewerKey,
  type DesktopWindowState,
  type LauncherId,
  type ViewerPayload,
  type WindowKind,
} from "@/components/desktop/window";
import {
  EXPLORER_META,
  ExplorerApp,
  type ExplorerFolder,
} from "@/components/desktop/explorer-app";
import { AppLauncher } from "@/components/desktop/app-launcher";
import { RuntimeMonitor } from "@/components/desktop/runtime-monitor";
import { MobileShell } from "@/components/desktop/mobile-shell";
import { ClockDate, ClockTime } from "@/components/desktop/clock";
import { DesktopWallpaper, TiltCard } from "@/components/desktop/desktop-wallpaper";

function AppLoading() {
  return (
    <div className="grid h-full place-items-center p-6 text-xs text-muted-foreground">
      Loading…
    </div>
  );
}

// Apps load only when their window opens, so the first page load stays small.
const ViewerApp = dynamic(
  () => import("@/components/desktop/viewer-app").then((mod) => mod.ViewerApp),
  { loading: () => <AppLoading />, ssr: false },
);
const BrowserApp = dynamic(
  () => import("@/components/desktop/browser-app").then((mod) => mod.BrowserApp),
  { loading: () => <AppLoading />, ssr: false },
);
const TerminalApp = dynamic(
  () => import("@/components/desktop/terminal-app").then((mod) => mod.TerminalApp),
  { loading: () => <AppLoading />, ssr: false },
);
const ChatApp = dynamic(
  () => import("@/components/desktop/chat-app").then((mod) => mod.ChatApp),
  { loading: () => <AppLoading />, ssr: false },
);
const PdfViewerApp = dynamic(
  () => import("@/components/desktop/pdf-viewer-app").then((mod) => mod.PdfViewerApp),
  { loading: () => <AppLoading />, ssr: false },
);
const MailApp = dynamic(
  () => import("@/components/desktop/mail-app").then((mod) => mod.MailApp),
  { loading: () => <AppLoading />, ssr: false },
);
const TaskManagerApp = dynamic(
  () =>
    import("@/components/desktop/task-manager-app").then((mod) => mod.TaskManagerApp),
  { loading: () => <AppLoading />, ssr: false },
);
const ToolApp = dynamic(
  () => import("@/components/desktop/tool-app").then((mod) => mod.ToolApp),
  { loading: () => <AppLoading />, ssr: false },
);

interface DesktopProps {
  data: PortfolioData;
  chatAvailable: boolean;
}

const DOCK_AUTOHIDE_KEY = "portfolio-dock-autohide";

type ContextMenuState = { x: number; y: number; kind: "desktop" | "dock" };

type Launcher = {
  id: LauncherId;
  windowId: string;
  label: string;
  icon: AppIconName;
};

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function Desktop({ data, chatAvailable }: DesktopProps) {
  const resumeUrl = data.profile.resumeUrl?.trim() ?? "";
  const resumeHref =
    resumeUrl && (resumeUrl.startsWith("/") || isHttpUrl(resumeUrl)) ? resumeUrl : "";
  const { resolvedTheme, setTheme } = useTheme();

  const folders = useMemo<Launcher[]>(
    () => [
      {
        id: "about",
        windowId: "explorer:about",
        label: "About",
        icon: "about",
      },
      {
        id: "projects",
        windowId: "explorer:projects",
        label: "Projects",
        icon: "projects",
      },
    ],
    [],
  );

  const apps = useMemo<Launcher[]>(() => {
    const list: Launcher[] = [
      {
        id: "explorer",
        windowId: "explorer",
        label: "Explorer",
        icon: "explorer",
      },
      {
        id: "browser",
        windowId: "browser",
        label: "Browser",
        icon: "browser",
      },
      {
        id: "terminal",
        windowId: "terminal",
        label: "Terminal",
        icon: "terminal",
      },
      {
        id: "mail",
        windowId: "mail",
        label: "Mail",
        icon: "mail",
      },
      {
        id: "pdf",
        windowId: "pdf",
        label: "PDF viewer",
        icon: "pdf",
      },
      {
        id: "taskmanager",
        windowId: "taskmanager",
        label: "Task manager",
        icon: "taskmanager",
      },
    ];
    if (chatAvailable) {
      list.push({
        id: "chat",
        windowId: "chat",
        label: "AI chat",
        icon: "chat",
      });
    }
    return list;
  }, [chatAvailable]);

  const [windows, setWindows] = useState<DesktopWindowState[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [dockAutoHide, setDockAutoHide] = useState(false);
  // Stay empty until the screen size is known, so phones never flash the desktop layout.
  const [layout, setLayout] = useState<"pending" | "mobile" | "desktop">("pending");
  const [dockRevealed, setDockRevealed] = useState(false);
  const contextMenuRef = useRef<ContextMenuState | null>(null);
  const dockHoveredRef = useRef(false);
  const dockHideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Narrow screens use the phone layout. Short, wide touch screens (a phone
    // turned sideways) also use it, because the desktop layout does not fit.
    const query = window.matchMedia(
      "(max-width: 767px), (max-height: 500px) and (pointer: coarse)",
    );
    const update = () => setLayout(query.matches ? "mobile" : "desktop");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const keepInView = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setWindows((prev) => {
        let changed = false;
        const next = prev.map((win) => {
          if (win.maximized) return win;
          const width = Math.min(win.width, Math.max(280, vw - 16));
          const height = Math.min(win.height, Math.max(280, vh - 112));
          const x = Math.min(Math.max(4, win.x), Math.max(4, vw - width - 4));
          const y = Math.min(Math.max(44, win.y), Math.max(44, vh - height - 76));
          if (x === win.x && y === win.y && width === win.width && height === win.height) {
            return win;
          }
          changed = true;
          return { ...win, x, y, width, height };
        });
        return changed ? next : prev;
      });
    };
    window.addEventListener("resize", keepInView);
    return () => window.removeEventListener("resize", keepInView);
  }, []);

  useEffect(() => {
    try {
      setDockAutoHide(window.localStorage.getItem(DOCK_AUTOHIDE_KEY) === "1");
    } catch {
      // Ignore storage errors and keep the dock always visible.
    }
  }, []);

  useEffect(() => {
    contextMenuRef.current = contextMenu;
  }, [contextMenu]);

  useEffect(() => {
    if (!contextMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setContextMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [contextMenu]);

  useEffect(() => {
    if (!dockAutoHide || contextMenu?.kind === "dock") return;
    const timer = window.setTimeout(() => {
      if (!dockHoveredRef.current) setDockRevealed(false);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [contextMenu, dockAutoHide]);

  const clearDockHideTimer = () => {
    if (dockHideTimerRef.current !== null) {
      window.clearTimeout(dockHideTimerRef.current);
      dockHideTimerRef.current = null;
    }
  };

  const scheduleDockHide = () => {
    clearDockHideTimer();
    dockHideTimerRef.current = window.setTimeout(() => {
      dockHideTimerRef.current = null;
      if (!dockHoveredRef.current && contextMenuRef.current?.kind !== "dock") {
        setDockRevealed(false);
      }
    }, 350);
  };

  const toggleDockAutoHide = () => {
    clearDockHideTimer();
    setDockAutoHide((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(DOCK_AUTOHIDE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
    setDockRevealed(true);
    setContextMenu(null);
  };

  const openWindow = (spec: {
    id: string;
    kind: WindowKind;
    title: string;
    payload?: string;
    size: { width: number; height: number };
  }) => {
    setWindows((prev) => {
      const existing = prev.find((win) => win.id === spec.id);
      const highest = prev.reduce((max, win) => Math.max(max, win.z), 100);
      if (existing) {
        return prev.map((win) =>
          win.id === spec.id
            ? {
                ...win,
                title: spec.title,
                payload: spec.payload ?? win.payload,
                minimized: false,
                z: highest + 1,
              }
            : win,
        );
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = vw < 640 ? 8 : 16;
      const width = Math.min(spec.size.width, Math.max(280, vw - margin * 2));
      const height = Math.min(spec.size.height, Math.max(280, vh - 132));
      const cascade = prev.length % 4;
      const centeredX = Math.round((vw - width) / 2 - (vw >= 768 ? 20 : 0) + cascade * 24);
      const centeredY = Math.round((vh - height) / 2 - 16 + cascade * 18);
      const x =
        vw < 768
          ? 8
          : Math.min(Math.max(margin, centeredX), Math.max(margin, vw - width - margin));
      const y =
        vh < 768
          ? 52
          : Math.min(Math.max(48, centeredY), Math.max(48, vh - height - 92));
      return [
        ...prev,
        {
          id: spec.id,
          kind: spec.kind,
          title: spec.title,
          payload: spec.payload,
          x,
          y,
          width,
          height,
          z: highest + 1,
          minimized: false,
          maximized: false,
        },
      ];
    });
    setFocusedId(spec.id);
    setContextMenu(null);
  };

  const openExplorer = (folder: ExplorerFolder) => {
    const meta = EXPLORER_META[folder];
    openWindow({
      id: `explorer:${folder}`,
      kind: "explorer",
      title: meta.title,
      payload: folder,
      size: { width: meta.width, height: meta.height },
    });
  };

  const openTool = (tool: string) => {
    openWindow({
      id: `tool:${tool}`,
      kind: "tool",
      title: `${tool} — tool`,
      payload: tool,
      size: { width: 560, height: 420 },
    });
  };

  const openViewer = (viewer: ViewerPayload, title: string) => {
    openWindow({
      id: `viewer:${viewerKey(viewer)}`,
      kind: "viewer",
      title: `${title} — viewer`,
      payload: JSON.stringify(viewer),
      size: { width: 780, height: 620 },
    });
  };

  const openBrowser = (url: string, title?: string) => {
    openWindow({
      id: "browser",
      kind: "browser",
      title: title ? `${title} — browser` : `browser — ${hostOf(url)}`,
      payload: url,
      size: { width: 920, height: 640 },
    });
  };

  const navigateBrowser = (url: string) => {
    setWindows((prev) =>
      prev.map((win) =>
        win.id === "browser"
          ? {
              ...win,
              payload: url,
              title: url ? `browser — ${hostOf(url)}` : "browser — bookmarks",
            }
          : win,
      ),
    );
  };

  const openPdf = (file?: { url: string; name?: string }) => {
    openWindow({
      id: "pdf",
      kind: "pdf",
      title: file ? `${file.name ?? "cv.pdf"} — PDF viewer` : "PDF viewer",
      payload: file ? JSON.stringify(file) : undefined,
      size: { width: 860, height: 660 },
    });
  };

  const openLauncher = (id: LauncherId) => {
    if (id === "terminal") {
      openWindow({
        id: "terminal",
        kind: "terminal",
        title: "~/terminal",
        size: { width: 720, height: 480 },
      });
      return;
    }
    if (id === "chat") {
      if (!chatAvailable) return;
      openWindow({
        id: "chat",
        kind: "chat",
        title: "~/assistant",
        size: { width: 420, height: 560 },
      });
      return;
    }
    if (id === "about" || id === "pdf") {
      openPdf();
      return;
    }
    if (id === "resume") {
      openPdf(resumeHref ? { url: resumeHref, name: "cv.pdf" } : undefined);
      return;
    }
    if (id === "mail") {
      openWindow({
        id: "mail",
        kind: "mail",
        title: "Mail",
        payload: `compose:${Date.now()}`,
        size: { width: 920, height: 620 },
      });
      return;
    }
    if (id === "browser") {
      openWindow({
        id: "browser",
        kind: "browser",
        title: "browser — bookmarks",
        payload: "",
        size: { width: 980, height: 660 },
      });
      return;
    }
    if (id === "taskmanager") {
      openWindow({
        id: "taskmanager",
        kind: "taskmanager",
        title: "taskmgr",
        size: { width: 520, height: 520 },
      });
      return;
    }
    if (id === "explorer") {
      openExplorer("recents");
      return;
    }
    openExplorer(id);
  };

  const focusWindow = (id: string) => {
    setFocusedId(id);
    setWindows((prev) => {
      const target = prev.find((win) => win.id === id);
      if (!target) return prev;
      const highest = prev.reduce((max, win) => Math.max(max, win.z), 100);
      if (target.z === highest) return prev;
      return prev.map((win) => (win.id === id ? { ...win, z: highest + 1 } : win));
    });
  };

  const closeWindow = (id: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((win) => win.id !== id);
      if (focusedId === id) {
        const next = remaining
          .filter((win) => !win.minimized)
          .sort((a, b) => b.z - a.z)[0];
        setFocusedId(next?.id ?? null);
      }
      return remaining;
    });
  };

  const minimizeWindow = (id: string) => {
    setWindows((prev) => {
      const updated = prev.map((win) =>
        win.id === id ? { ...win, minimized: true } : win,
      );
      if (focusedId === id) {
        const next = updated
          .filter((win) => !win.minimized)
          .sort((a, b) => b.z - a.z)[0];
        setFocusedId(next?.id ?? null);
      }
      return updated;
    });
  };

  const toggleMaximize = (id: string) => {
    setWindows((prev) =>
      prev.map((win) =>
        win.id === id ? { ...win, maximized: !win.maximized } : win,
      ),
    );
    focusWindow(id);
  };

  const moveWindow = (id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((win) => (win.id === id ? { ...win, x, y } : win)));
  };

  const hasWindow = (id: string) => windows.some((win) => win.id === id);
  const launcherOpen = (id: LauncherId) =>
    windows.some((win) => {
      if (id === "explorer") return win.kind === "explorer";
      if (id === "pdf" || id === "resume") return win.kind === "pdf";
      if (id === "mail") return win.kind === "mail";
      if (id === "browser") return win.kind === "browser";
      if (id === "terminal") return win.kind === "terminal";
      if (id === "taskmanager") return win.kind === "taskmanager";
      if (id === "chat") return win.kind === "chat";
      return win.id === `explorer:${id}`;
    });
  const launcherActive = (id: LauncherId) =>
    windows.some((win) => {
      if (!focusedId || win.id !== focusedId) return false;
      if (id === "explorer") return win.kind === "explorer";
      if (id === "pdf" || id === "resume") return win.kind === "pdf";
      if (id === "mail") return win.kind === "mail";
      if (id === "browser") return win.kind === "browser";
      if (id === "terminal") return win.kind === "terminal";
      if (id === "taskmanager") return win.kind === "taskmanager";
      if (id === "chat") return win.kind === "chat";
      return win.id === `explorer:${id}`;
    });
  const avatarSrc = data.profile.avatar.src;

  const setPdfTitle = useCallback((name: string) => {
    const title = name ? `${name} — PDF viewer` : "PDF viewer";
    setWindows((prev) => {
      if (prev.every((win) => win.kind !== "pdf" || win.title === title)) return prev;
      return prev.map((win) => (win.kind === "pdf" ? { ...win, title } : win));
    });
  }, []);

  const renderWindowContent = (win: DesktopWindowState) => {
    switch (win.kind) {
      case "explorer":
        return (
          <ExplorerApp
            data={data}
            folder={(win.payload ?? "about") as ExplorerFolder}
            onOpenBrowser={openBrowser}
            onOpenViewer={openViewer}
            onOpenPdf={() =>
              openPdf(resumeHref ? { url: resumeHref, name: "cv.pdf" } : undefined)
            }
            onOpenMail={() => openLauncher("mail")}
            onOpenTool={openTool}
            resumeHref={resumeHref}
          />
        );
      case "browser":
        return (
          <BrowserApp
            data={data}
            mobile={isMobile}
            onClose={() => closeWindow("browser")}
            onNavigate={navigateBrowser}
            onOpenFolder={openExplorer}
            url={win.payload ?? ""}
          />
        );
      case "pdf": {
        let pdfFile: { url: string; name?: string } | null = null;
        try {
          const parsed: unknown = JSON.parse(win.payload ?? "");
          if (
            parsed &&
            typeof parsed === "object" &&
            typeof (parsed as { url?: unknown }).url === "string"
          ) {
            pdfFile = parsed as { url: string; name?: string };
          }
        } catch {
          // No preset file: show the recents page.
        }
        return (
          <PdfViewerApp
            data={data}
            fileName={pdfFile?.name}
            fileUrl={pdfFile?.url}
            mobile={isMobile}
            onTitleChange={setPdfTitle}
            resumeHref={resumeHref}
          />
        );
      }
      case "mail":
        return <MailApp composeSignal={win.payload} data={data} />;
      case "viewer": {
        let viewer: ViewerPayload = { type: "about" };
        try {
          viewer = JSON.parse(win.payload ?? "") as ViewerPayload;
        } catch {
          // Keep the fallback viewer when the payload is invalid.
        }
        return (
          <ViewerApp
            data={data}
            onOpenBrowser={openBrowser}
            resumeHref={resumeHref}
            viewer={viewer}
          />
        );
      }
      case "terminal":
        return (
          <TerminalApp
            chatAvailable={chatAvailable}
            data={data}
            onOpen={openLauncher}
            onOpenBrowser={openBrowser}
            onOpenViewer={openViewer}
            resumeHref={resumeHref}
          />
        );
      case "taskmanager": {
        const usageFor = (kind: string) => {
          switch (kind) {
            case "browser":
              return 35;
            case "pdf":
              return 25;
            case "explorer":
              return 15;
            case "terminal":
              return 10;
            case "mail":
              return 12;
            case "chat":
              return 18;
            default:
              return 8;
          }
        };
        const processes = windows.map((win) => ({
          id: win.id,
          title: win.title,
          kind: win.kind,
          usage: usageFor(win.kind),
        }));
        return (
          <TaskManagerApp
            onKill={closeWindow}
            processes={processes}
          />
        );
      }
      case "tool":
        return <ToolApp tool={win.payload ?? "ping"} />;
      case "chat":
        return <ChatApp name={data.profile.name} />;
    }
  };

  const renderWindow = (win: DesktopWindowState) => (
    <AppErrorBoundary
      key={win.id}
      onClose={() => closeWindow(win.id)}
      resetKey={`${win.kind}:${win.payload ?? ""}`}
    >
      {renderWindowContent(win)}
    </AppErrorBoundary>
  );

  const isMobile = layout === "mobile";
  const dark = resolvedTheme === "dark";

  const contextAction = (action: () => void) => {
    setContextMenu(null);
    action();
  };

  const visibleWindows = windows.filter((win) => !win.minimized);
  const activeWindow =
    visibleWindows.find((win) => win.id === focusedId) ??
    [...visibleWindows].sort((a, b) => b.z - a.z)[0] ??
    null;

  if (layout === "pending") {
    return <div aria-hidden="true" className="relative h-[100dvh] w-full overflow-hidden bg-muted" />;
  }

  if (isMobile) {
    return (
      <MobileShell
        activeWindow={activeWindow}
        apps={apps}
        avatarSrc={avatarSrc}
        data={data}
        onCloseWindow={() => {
          if (activeWindow) closeWindow(activeWindow.id);
        }}
        onOpenContact={() => openExplorer("contact")}
        onOpenCv={() => openBrowser("/cv", "CV")}
        onOpenLauncher={openLauncher}
        onOpenMail={() => openLauncher("mail")}
        onOpenTool={openTool}
        renderWindow={renderWindow}
      />
    );
  }

  return (
    <div
      className="desktop-cursor relative h-[100dvh] w-full overflow-hidden bg-muted text-foreground"
      onContextMenu={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("[data-desktop-window], [data-desktop-ui], header")) return;
        event.preventDefault();
        setContextMenu({
          kind: "desktop",
          x: Math.max(8, Math.min(event.clientX, window.innerWidth - 216)),
          y: Math.max(8, Math.min(event.clientY, window.innerHeight - 360)),
        });
      }}
    >
      {/* Wallpaper */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <DesktopWallpaper
          avatarAlt={data.profile.avatar.alt || `${data.profile.name} photo`}
          avatarSrc={avatarSrc}
        />
      </div>

      {/* Menubar */}
      <Menubar
        data={data}
        onOpenAbout={() => openExplorer("about")}
        onOpenCv={() => openBrowser("/cv", "CV")}
      />

      {/* Desktop folders */}
      <div
        className="absolute left-3 right-3 top-12 z-10 grid grid-cols-4 gap-x-2 gap-y-1 sm:left-5 sm:top-16 sm:flex sm:w-24 sm:flex-col sm:gap-2"
        style={{ perspective: "900px" }}
      >
        {folders.map((launcher) => {
          const active = hasWindow(launcher.windowId);
          return (
            <button
              aria-label={`Open ${launcher.label}`}
              className="desktop-folder group flex flex-col items-center gap-1.5 rounded-xl p-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-primary"
              key={launcher.id}
              onClick={() => openLauncher(launcher.id)}
              style={{ transformStyle: "preserve-3d" }}
              type="button"
            >
              <span
                className={`inline-flex rounded-[1.15rem] transition-transform ${
                  active ? "ring-2 ring-primary ring-offset-2 ring-offset-white/30 dark:ring-white dark:ring-offset-black/40" : ""
                }`}
              >
                <AppIcon className="h-12 w-12" name={launcher.icon} />
              </span>
              <span className="mt-1 text-center text-[11px] font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
                {launcher.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Widgets */}
      <aside
        className="pointer-events-none absolute right-3 top-14 z-10 hidden w-56 space-y-2 md:block lg:right-5 lg:top-16 lg:w-64 lg:space-y-3 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain pr-1 pb-20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        data-desktop-ui
      >
        <TiltCard className="frosted-panel rounded-2xl p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Local time
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-tight lg:text-4xl">
            <ClockTime />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            <ClockDate />
          </p>
        </TiltCard>

        <div className="frosted-panel pointer-events-auto rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
              {avatarSrc ? (
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  sizes="40px"
                  src={avatarSrc}
                />
              ) : (
                <User aria-hidden="true" className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{data.profile.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {data.profile.title || data.profile.location}
              </p>
            </div>
          </div>
          {data.profile.facts.availability && (
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {data.profile.facts.availability}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              className="rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-[11px] transition-colors hover:border-primary/50 hover:bg-background hover:text-primary dark:bg-white/5"
              onClick={() => openLauncher("mail")}
              type="button"
            >
              mail me
            </button>
            <button
              className="rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-[11px] transition-colors hover:border-primary/50 hover:bg-background hover:text-primary dark:bg-white/5"
              onClick={() => openExplorer("contact")}
              type="button"
            >
              call me
            </button>
          </div>
        </div>

        <div className="pointer-events-auto">
          <RuntimeMonitor />
        </div>
      </aside>

      {/* Windows */}
      {windows
        .filter((win) => !win.minimized)
        .map((win) => (
          <DesktopWindow
            active={focusedId === win.id}
            key={win.id}
            onClose={() => closeWindow(win.id)}
            onFocus={() => focusWindow(win.id)}
            onMinimize={() => minimizeWindow(win.id)}
            onMove={(x, y) => moveWindow(win.id, x, y)}
            onToggleMaximize={() => toggleMaximize(win.id)}
            win={win}
          >
            {renderWindow(win)}
          </DesktopWindow>
        ))}

      {/* Auto-hide dock hover zone */}
      {dockAutoHide && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 z-[940] h-4"
          data-desktop-ui
          onPointerEnter={() => {
            clearDockHideTimer();
            setDockRevealed(true);
          }}
          onPointerLeave={() => {
            if (!dockHoveredRef.current) scheduleDockHide();
          }}
        />
      )}

      {/* Dock */}
      <nav
        aria-label="Desktop dock"
        className={`liquid-dock fixed bottom-3 left-1/2 z-[950] max-w-[calc(100vw-1rem)] -translate-x-1/2 rounded-[1.9rem] px-2 py-2 transition-all duration-300 ease-out sm:px-3 ${
          dockAutoHide && !dockRevealed && contextMenu?.kind !== "dock"
            ? "pointer-events-none translate-y-[calc(100%+1.5rem)] opacity-0"
            : "translate-y-0 opacity-100"
        }`}
        data-desktop-ui
        onContextMenu={(event) => {
          event.preventDefault();
          setContextMenu({
            kind: "dock",
            x: Math.max(8, Math.min(event.clientX - 104, window.innerWidth - 216)),
            y: Math.max(48, event.clientY - 88),
          });
        }}
        onPointerEnter={() => {
          clearDockHideTimer();
          dockHoveredRef.current = true;
          if (dockAutoHide) setDockRevealed(true);
        }}
        onPointerLeave={() => {
          dockHoveredRef.current = false;
          if (dockAutoHide) scheduleDockHide();
        }}
        style={{ perspective: "700px" }}
      >
        <div className="flex items-end gap-0.5 sm:gap-1.5">
          {(() => {
            const renderDockIcon = (launcher: Launcher) => {
              const open = launcherOpen(launcher.id);
              const active = launcherActive(launcher.id);
              return (
                <div className="group relative shrink-0" key={launcher.id}>
                  <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2 py-1 font-mono text-[10px] text-popover-foreground shadow group-hover:block">
                    {launcher.label}
                  </span>
                  <button
                    aria-label={`Open ${launcher.label}`}
                    className={`dock-icon grid place-items-center rounded-[1.1rem] outline-none transition-transform focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      active ? "scale-110" : ""
                    }`}
                    onClick={() =>
                      launcher.id === "about"
                        ? openBrowser("/cv", "CV")
                        : openLauncher(launcher.id)
                    }
                    style={{ transformStyle: "preserve-3d" }}
                    type="button"
                  >
                    <AppIcon className="h-11 w-11 sm:h-12 sm:w-12" name={launcher.icon} />
                  </button>
                  {open && (
                    <span
                      className={`absolute -bottom-1 left-1/2 h-1 -translate-x-1/2 rounded-full shadow-[0_0_4px_rgba(0,0,0,0.35)] ${
                        active
                          ? "w-3.5 bg-sky-500 dark:bg-white"
                          : "w-1 bg-foreground/70 dark:bg-white/80"
                      }`}
                    />
                  )}
                </div>
              );
            };
            return (
              <>
                {apps.map(renderDockIcon)}
                <span className="mx-0.5 hidden h-8 w-px self-center bg-foreground/15 dark:bg-white/20 sm:mx-1 sm:block" />
                <div className="hidden items-end gap-0.5 sm:flex sm:gap-1.5">
                  {folders.map(renderDockIcon)}
                </div>
                <span className="mx-0.5 hidden h-8 w-px self-center bg-foreground/15 dark:bg-white/20 sm:mx-1 sm:block" />
                <div className="group relative shrink-0">
                  <span className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-popover px-2 py-1 font-mono text-[10px] text-popover-foreground shadow group-hover:block">
                    Launcher
                  </span>
                  <button
                    aria-label="Open app launcher"
                    className="dock-icon grid place-items-center rounded-[1.1rem] outline-none transition-transform focus-visible:ring-2 focus-visible:ring-sky-500"
                    onClick={() => setStartOpen(true)}
                    type="button"
                  >
                    <AppIcon className="h-11 w-11 sm:h-12 sm:w-12" name="launchpad" />
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      </nav>

      <AppLauncher
        apps={[...apps, ...folders].map(({ id, label, icon }) => ({ id, label, icon }))}
        onClose={() => setStartOpen(false)}
        onOpenLauncher={openLauncher}
        onOpenTool={openTool}
        open={startOpen}
      />

      {/* Desktop context menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-[970]"
            onContextMenu={(event) => {
              event.preventDefault();
              setContextMenu(null);
            }}
            onPointerDown={() => setContextMenu(null)}
          />
          <div
            className="fixed z-[980] w-52 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)] backdrop-blur-2xl dark:border-white/10"
            role="menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            {contextMenu.kind === "dock" ? (
              <>
                <button
                  aria-checked={dockAutoHide}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={toggleDockAutoHide}
                  role="menuitemcheckbox"
                  type="button"
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                      dockAutoHide
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {dockAutoHide && <Check aria-hidden="true" className="h-3 w-3" />}
                  </span>
                  Auto-hide dock
                </button>
              </>
            ) : (
              <>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => openLauncher("explorer"))}
                  role="menuitem"
                  type="button"
                >
                  <FolderOpen aria-hidden="true" className="h-3.5 w-3.5 text-sky-500" />
                  Open Explorer
                </button>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => openLauncher("browser"))}
                  role="menuitem"
                  type="button"
                >
                  <Compass aria-hidden="true" className="h-3.5 w-3.5 text-cyan-600" />
                  Open browser
                </button>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => openLauncher("terminal"))}
                  role="menuitem"
                  type="button"
                >
                  <Terminal aria-hidden="true" className="h-3.5 w-3.5 text-foreground/70" />
                  Open terminal
                </button>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => openLauncher("mail"))}
                  role="menuitem"
                  type="button"
                >
                  <Mail aria-hidden="true" className="h-3.5 w-3.5 text-indigo-500" />
                  New message
                </button>
                {chatAvailable && (
                  <button
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                    onClick={() => contextAction(() => openLauncher("chat"))}
                    role="menuitem"
                    type="button"
                  >
                    <Bot aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                    Open AI chat
                  </button>
                )}
                <div className="my-1 h-px bg-border/70" />
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() =>
                    contextAction(() => setTheme(dark ? "light" : "dark"))
                  }
                  role="menuitem"
                  type="button"
                >
                  {dark ? (
                    <Sun aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                  ) : (
                    <Moon aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  {dark ? "Use light theme" : "Use dark theme"}
                </button>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => openExplorer("about"))}
                  role="menuitem"
                  type="button"
                >
                  <User aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                  About me
                </button>
                <div className="my-1 h-px bg-border/70" />
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
                  onClick={() => contextAction(() => window.location.reload())}
                  role="menuitem"
                  type="button"
                >
                  <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                  Refresh desktop
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
