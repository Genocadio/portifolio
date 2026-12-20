"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  FolderOpen,
  Globe,
  Info,
  LogIn,
  LogOut,
  Monitor,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import type { SimpleIcon } from "simple-icons";
import {
  siFramer,
  siLucide,
  siNextdotjs,
  siRadixui,
  siReact,
  siSupabase,
  siTailwindcss,
  siTypescript,
} from "simple-icons";
import type { PortfolioData } from "@/app/data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { ThemeToggle } from "@/app/components/theme-toggle";
import { SpeedControl } from "@/components/desktop/speed-test";
import { ClockDate, ClockTime } from "@/components/desktop/clock";
import {
  loadNetworkMeta,
  readVisitorInfo,
  type NetworkMeta,
  type VisitorInfo,
} from "@/components/desktop/network-info";

function useDismiss(
  open: boolean,
  ref: RefObject<HTMLDivElement | null>,
  close: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref, close]);
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,120px)_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-foreground">{value}</dd>
    </div>
  );
}

function SwitchUserOverlay({
  configured,
  message,
  onClose,
  onMessage,
  avatarSrc,
  supabase,
}: {
  configured: boolean;
  message: string;
  onClose: () => void;
  onMessage: (message: string) => void;
  avatarSrc?: string;
  supabase: SupabaseClient | null;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    onMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      onMessage("User not found.");
      return;
    }
    if (data.session?.user.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setBusy(false);
      setPassword("");
      onMessage("User not found.");
      return;
    }
    setBusy(false);
    setPassword("");
    onClose();
    window.location.assign("/admin");
  }

  const day = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: false });
  const canSubmit = email.trim().length > 0 && !busy && configured;

  return (
    <div
      aria-label="Log in"
      aria-modal="true"
      className="fixed inset-0 z-[990] overflow-hidden bg-[linear-gradient(180deg,#5a86b8_0%,#93b2ce_30%,#d9b89a_62%,#8d7267_100%)] text-white select-none"
      role="dialog"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-black/10 backdrop-blur-[1px]" />

      <div className="relative z-10 flex min-h-screen flex-col px-6 py-10 sm:py-12">
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="mb-10 sm:mb-14 text-center">
            <div className="text-[clamp(4rem,10vw,7rem)] font-semibold leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.25)]">
              {time}
            </div>
            <div className="mt-3 text-xl sm:text-3xl font-medium text-white/90 drop-shadow">
              {day}
            </div>
          </div>

          <div className="flex w-full max-w-[300px] flex-col items-center">
            <div className="mb-8 h-[88px] w-[88px] rounded-full bg-white/20 ring-1 ring-white/30 shadow-2xl backdrop-blur-md overflow-hidden flex items-center justify-center text-white/90">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-12 w-12" fill="currentColor">
                <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
              </svg>
            </div>

            <form className="w-full space-y-2.5" onSubmit={signIn}>
              <div>
                <label className="sr-only" htmlFor="switch-name">Name</label>
                <input
                  autoComplete="username"
                  id="switch-name"
                  className="h-9 w-full rounded-lg border border-white/25 bg-white/20 px-3 text-[13px] text-white placeholder:text-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)] backdrop-blur-md outline-none focus:border-white/55 focus:bg-white/25"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Name"
                  required
                  type="text"
                  value={email}
                />
              </div>
              <div>
                <label className="sr-only" htmlFor="switch-password">Enter Password</label>
                <input
                  autoComplete="current-password"
                  id="switch-password"
                  className="h-9 w-full rounded-lg border border-white/25 bg-white/20 px-3 text-[13px] text-white placeholder:text-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)] backdrop-blur-md outline-none focus:border-white/55 focus:bg-white/25"
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter Password"
                  required
                  type="password"
                  value={password}
                />
              </div>
              <div className="min-h-[20px] pt-1 text-center">
                {message ? (
                  <p role="status" className="text-[13px] text-white/95 drop-shadow">{message}</p>
                ) : busy ? (
                  <p className="text-[12px] text-white/70">Logging in…</p>
                ) : !configured ? (
                  <p className="text-[12px] text-white/70">Login is not configured.</p>
                ) : null}
              </div>
            </form>
          </div>
        </div>

        <div className="flex items-end justify-center pb-2 sm:pb-4">
          {canSubmit ? (
            <button
              type="button"
              onClick={(e) => {
                const form = (e.currentTarget.closest('[role="dialog"]') as HTMLElement | null)?.querySelector("form");
                if (form) form.requestSubmit();
              }}
              className="group flex flex-col items-center gap-2 text-white/90 hover:text-white"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25 ring-1 ring-white/35 backdrop-blur-md group-hover:bg-white/35 transition-colors shadow-lg">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </div>
              <span className="text-[11px] font-medium drop-shadow">Continue</span>
            </button>
          ) : (
            <button type="button" onClick={onClose} className="group flex flex-col items-center gap-2 text-white/90 hover:text-white">
              <div className="h-10 w-10 rounded-full bg-white/20 ring-1 ring-white/25 backdrop-blur-md group-hover:bg-white/30 transition-colors animate-[guest-wiggle_2.2s_ease-in-out_infinite] overflow-hidden flex items-center justify-center">
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarSrc} alt="" className="h-full w-full object-cover" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor">
                    <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
                  </svg>
                )}
              </div>
              <span className="text-[11px] font-medium drop-shadow">Guest</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function AccountMenu({ avatarSrc }: { avatarSrc?: string }) {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(
    () => (configured ? getSupabaseClient() : null),
    [configured],
  );
  const [session, setSession] = useState<Session | null>(null);
  const [open, setOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [message, setMessage] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, () => setOpen(false));

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  async function logOut() {
    setOpen(false);
    if (supabase && session) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setMessage("");
    setSwitcherOpen(true);
  }

  return (
    <div className="relative flex items-center" ref={ref}>
      <button
        aria-expanded={open}
        aria-label="Account menu"
        className="touch-target relative grid h-7 w-7 place-items-center rounded-full border border-white/40 bg-white/30 text-slate-900 shadow-sm backdrop-blur-xl transition-colors hover:border-primary/50 hover:bg-white/55 dark:border-white/10 dark:bg-white/10 dark:text-foreground dark:hover:bg-white/15"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <UserRound aria-hidden="true" className="h-3.5 w-3.5" />
        {session && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-background bg-emerald-500" />
        )}
      </button>

      {open && (
        <div className="fixed right-2 top-12 z-[960] w-56 max-w-[calc(100vw-1rem)] rounded-xl border border-slate-400/60 bg-popover p-1.5 text-popover-foreground shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-popover/95">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                session ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              }`}
            >
              {session ? (
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
              ) : (
                <UserRound aria-hidden="true" className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">
                {session ? "Admin" : "Guest"}
              </p>
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                {session ? session.user.email : "Browsing as guest"}
              </p>
            </div>
          </div>
          <div className="my-1 h-px bg-border/70" />
          <button
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted"
            onClick={() => void logOut()}
            role="menuitem"
            type="button"
          >
            <LogOut aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
            Log out
          </button>
        </div>
      )}

      {switcherOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <SwitchUserOverlay
            configured={configured}
            message={message}
            onClose={() => {
              setSwitcherOpen(false);
              setMessage("");
            }}
            onMessage={setMessage}
            avatarSrc={avatarSrc}
            supabase={supabase}
          />,
          document.body,
        )}
    </div>
  );
}

const stack: { name: string; version: string; note: string; icon: SimpleIcon }[] = [
  { name: "Next.js", version: "16.5.3", note: "App Router framework", icon: siNextdotjs },
  { name: "React", version: "19", note: "UI runtime", icon: siReact },
  { name: "TypeScript", version: "5", note: "Type-safe code", icon: siTypescript },
  { name: "Tailwind CSS", version: "3.4", note: "Styling system", icon: siTailwindcss },
  { name: "Framer Motion", version: "12", note: "Motion & animation", icon: siFramer },
  { name: "Supabase", version: "2.x", note: "Auth, database, storage", icon: siSupabase },
  { name: "Radix UI", version: "primitives", note: "Accessible UI base", icon: siRadixui },
  { name: "Lucide", version: "icons", note: "Icon system", icon: siLucide },
];

function TechMark({ icon, className }: { icon: SimpleIcon; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d={icon.path} />
    </svg>
  );
}

function AboutOsDialog({
  data,
  onClose,
  visitor,
  meta,
  metaLoaded,
}: {
  data: PortfolioData;
  onClose: () => void;
  visitor: VisitorInfo | null;
  meta: NetworkMeta | null;
  metaLoaded: boolean;
}) {
  const { profile } = data;
  const metaText = (value: string) => (!metaLoaded ? "Checking…" : value || "Unavailable");
  const location = meta ? [meta.city, meta.country].filter(Boolean).join(", ") : "";
  const provider = meta ? [meta.isp, meta.asn].filter(Boolean).join(" · ") : "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[970] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="About this system">
      <button aria-label="Close" className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} type="button" />

      <div className="window-in relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[0_24px_70px_-16px_rgba(0,0,0,0.45)] dark:border-white/15">
        <div className="relative flex h-10 shrink-0 select-none items-center justify-center border-b border-border bg-muted px-16 dark:border-white/10 dark:bg-muted/60">
          <div className="group absolute left-3 flex items-center gap-2">
            <button
              aria-label="Close"
              className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 bg-[#ff5f57] text-black/60 transition-colors hover:bg-[#e0443e]"
              onClick={onClose}
              title="Close"
              type="button"
            >
              <X aria-hidden="true" className="h-2 w-2 opacity-0 group-hover:opacity-100" strokeWidth={3} />
            </button>
            <span className="h-3.5 w-3.5 rounded-full border border-black/15 bg-[#febc2e]" />
            <span className="hidden h-3.5 w-3.5 rounded-full border border-black/15 bg-[#28c840] md:block" />
          </div>
          <span className="truncate text-xs font-semibold text-foreground/80">About this system</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-card">
          <div className="mx-auto w-full max-w-2xl space-y-6 p-5 sm:p-6">
            <div className="flex flex-col items-center text-center">
              <span className="relative grid h-20 w-20 place-items-center overflow-hidden rounded-full border border-border bg-muted">
                {profile.avatar?.src ? (
                  <Image alt="" className="object-cover" fill sizes="80px" src={profile.avatar.src} />
                ) : (
                  <UserRound aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
                )}
              </span>
              <h2 className="mt-3 text-lg font-semibold tracking-tight">{profile.name || "Portfolio"}</h2>
              <p className="text-sm text-muted-foreground">{profile.title || "Personal portfolio"}</p>
            </div>

            <section className="text-center">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <Info aria-hidden="true" className="h-4 w-4 text-primary" />
                About
              </div>
              <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">
                A personal portfolio presented as a desktop experience.
              </p>
              <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background text-left">
                <dl className="divide-y px-4">
                  <InfoRow label="Device name" value={profile.name ? `${profile.name.split(" ")[0]}'s Portfolio` : "Portfolio"} />
                  <InfoRow label="OS" value="NexxOS (Web)" />
                  <InfoRow label="Experience" value="Desktop portfolio / interactive CV" />
                  <InfoRow label="Built by" value={profile.name || "—"} />
                  <InfoRow label="Location" value={profile.location || "—"} />
                </dl>
              </div>
            </section>

            <section className="text-center">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <Cpu aria-hidden="true" className="h-4 w-4 text-primary" />
                Built with
              </div>
              <div className="mt-3 grid gap-2 text-left sm:grid-cols-2">
                {stack.map((item) => (
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3" key={item.name}>
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-[color:var(--brand)] dark:text-foreground"
                      style={{ "--brand": `#${item.icon.hex}` } as CSSProperties}
                    >
                      <TechMark className="h-5 w-5" icon={item.icon} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.note}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{item.version}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="text-center">
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <Globe aria-hidden="true" className="h-4 w-4 text-primary" />
                About you
                <span className="text-xs font-normal text-muted-foreground">(from your browser/network)</span>
              </div>
              <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background text-left">
                <dl className="divide-y px-4">
                  <InfoRow label="IP address" value={metaText(meta?.ip ?? "")} />
                  <InfoRow label="Internet provider" value={metaText(provider)} />
                  <InfoRow label="Approx. location" value={metaText(location)} />
                  <InfoRow label="Browser" value={visitor?.browser ?? "—"} />
                  <InfoRow label="System" value={visitor?.os ?? "—"} />
                  <InfoRow label="Language" value={visitor?.language ?? "—"} />
                  <InfoRow label="Time zone" value={visitor?.timezone ?? "—"} />
                  <InfoRow label="Screen" value={visitor?.screen ?? "—"} />
                  <InfoRow label="CPU threads" value={visitor?.cores ?? "—"} />
                  <InfoRow label="Connection" value={visitor?.connection ?? "—"} />
                </dl>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                These values are read locally from your browser and a public IP lookup. They may be approximate.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function NameMenu({
  data,
  onOpenAbout,
  onOpenCv,
}: {
  data: PortfolioData;
  onOpenAbout: () => void;
  onOpenCv: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [aboutOsOpen, setAboutOsOpen] = useState(false);
  const [meta, setMeta] = useState<NetworkMeta | null>(null);
  const [metaLoaded, setMetaLoaded] = useState(false);
  const [visitor, setVisitor] = useState<VisitorInfo | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, () => setOpen(false));
  const { profile } = data;
  const about = profile.about || profile.description;

  useEffect(() => {
    let active = true;
    void loadNetworkMeta().then((value) => {
      if (!active) return;
      setMeta(value);
      setMetaLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open && !aboutOsOpen) return;
    setVisitor(readVisitorInfo());
  }, [open, aboutOsOpen]);

  return (
    <div className="relative flex min-w-0 items-center" ref={ref}>
      <button
        aria-expanded={open}
        aria-label="Open system menu"
        className="touch-target flex min-w-0 items-center gap-1.5 rounded-full border border-white/40 bg-white/30 px-2.5 py-1 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-xl transition-colors hover:border-primary/50 hover:bg-white/55 dark:border-white/10 dark:bg-white/10 dark:text-foreground dark:hover:bg-white/15"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
        <span className="truncate">{profile.name || "Portfolio"}</span>
        <ChevronDown aria-hidden="true" className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="fixed left-2 top-12 z-[960] w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-slate-400/60 bg-popover p-2 text-popover-foreground shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-popover/95">
          <div className="flex items-center gap-3 px-2 py-2">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
              {profile.avatar?.src ? (
                <Image alt="" className="object-cover" fill sizes="44px" src={profile.avatar.src} />
              ) : (
                <UserRound aria-hidden="true" className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{profile.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {profile.title || profile.location || "Portfolio"}
              </p>
            </div>
          </div>

          {about && (
            <p className="px-2 pb-2 text-xs leading-5 text-muted-foreground line-clamp-2">{about}</p>
          )}

          <div className="my-1 h-px bg-border/70" />

          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <UserRound aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">About me</span>
              <span className="block text-xs text-muted-foreground">Open folder or web CV</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <button
                aria-label="Open About folder"
                className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-background text-sky-600 transition-colors hover:border-sky-500/50 hover:bg-sky-500/10 dark:text-sky-400"
                onClick={() => {
                  setOpen(false);
                  onOpenAbout();
                }}
                title="Open About folder"
                type="button"
              >
                <FolderOpen aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                aria-label="Open CV in browser"
                className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-background text-emerald-600 transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/10 dark:text-emerald-400"
                onClick={() => {
                  setOpen(false);
                  onOpenCv();
                }}
                title="Open CV in browser"
                type="button"
              >
                <Globe aria-hidden="true" className="h-4 w-4" />
              </button>
            </span>
          </div>

          <button
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
            onClick={() => {
              setOpen(false);
              setVisitor(readVisitorInfo());
              setAboutOsOpen(true);
            }}
            type="button"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Monitor aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">About this system</span>
              <span className="block text-xs text-muted-foreground">Stack, modules and your session</span>
            </span>
            <ArrowRight aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      )}

      {aboutOsOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <AboutOsDialog
            data={data}
            meta={meta}
            metaLoaded={metaLoaded}
            onClose={() => setAboutOsOpen(false)}
            visitor={visitor}
          />,
          document.body,
        )}
    </div>
  );
}

interface MenubarProps {
  data: PortfolioData;
  onOpenAbout: () => void;
  onOpenCv: () => void;
}

export function Menubar({ data, onOpenAbout, onOpenCv }: MenubarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-[900] flex h-10 items-center justify-between gap-2 border-b border-white/25 bg-white/25 px-2 shadow-[0_4px_18px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/30 sm:px-3">
      <NameMenu data={data} onOpenAbout={onOpenAbout} onOpenCv={onOpenCv} />

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <SpeedControl />
        <ThemeToggle className="touch-target h-7 w-7 rounded-full" />
        <span className="px-1 font-mono text-[11px] text-muted-foreground">
          <span className="hidden sm:inline">
            <ClockDate /> ·{" "}
          </span>
          <ClockTime />
        </span>
        <AccountMenu avatarSrc={data.profile.avatar?.src} />
      </div>
    </header>
  );
}
