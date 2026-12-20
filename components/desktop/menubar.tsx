"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  ChevronDown,
  FolderOpen,
  Info,
  LogIn,
  LogOut,
  Settings2,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { ThemeToggle } from "@/app/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="grid grid-cols-[92px_1fr] gap-2 text-[11px]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-all font-mono text-[10px] text-foreground">{value}</dd>
    </div>
  );
}

function NamePill({
  data,
  onOpenAbout,
}: {
  data: PortfolioData;
  onOpenAbout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [meta, setMeta] = useState<NetworkMeta | null>(null);
  const [metaLoaded, setMetaLoaded] = useState(false);
  const [visitor, setVisitor] = useState<VisitorInfo | null>(null);
  const [aboutMeExpanded, setAboutMeExpanded] = useState(false);
  const [aboutYouExpanded, setAboutYouExpanded] = useState(false);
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
    if (!open) return;
    setVisitor(readVisitorInfo());
  }, [open]);

  const metaText = (value: string) =>
    !metaLoaded ? "Checking…" : value || "Unavailable";

  return (
    <div className="relative flex min-w-0 items-center" ref={ref}>
      <button
        aria-expanded={open}
        aria-label="About the portfolio owner"
        className="touch-target flex min-w-0 items-center gap-1.5 rounded-full border border-border/50 bg-background/50 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur transition-colors hover:border-primary/40"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
        <span className="truncate">{profile.name}</span>
      </button>

      {open && (
        <div className="fixed left-2 top-12 z-[960] max-h-[calc(100dvh-3.5rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-border/60 bg-popover/95 p-4 text-popover-foreground shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted">
              {profile.avatar.src ? (
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  sizes="44px"
                  src={profile.avatar.src}
                />
              ) : (
                <UserRound aria-hidden="true" className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{profile.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {profile.title || profile.location || "Portfolio owner"}
              </p>
            </div>
          </div>

          {about && (
            <div className="mt-3">
              <button
                aria-expanded={aboutMeExpanded}
                className="flex w-full items-center justify-between gap-2 text-left"
                onClick={() => setAboutMeExpanded((value) => !value)}
                type="button"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  About me
                </p>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
                    aboutMeExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>
              {aboutMeExpanded ? (
                <>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{about}</p>
                  {profile.facts.availability && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {profile.facts.availability}
                    </p>
                  )}
                  <button
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-700 transition-colors hover:bg-sky-500/20 dark:text-sky-300"
                    onClick={() => {
                      setOpen(false);
                      onOpenAbout();
                    }}
                    type="button"
                  >
                    <FolderOpen aria-hidden="true" className="h-3.5 w-3.5" />
                    View more
                    <ArrowRight aria-hidden="true" className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                  {about}
                </p>
              )}
            </div>
          )}

          <div className="my-3 h-px bg-border/70" />

          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="group relative flex items-center gap-1.5">
                <button
                  aria-expanded={aboutYouExpanded}
                  className="text-left"
                  onClick={() => setAboutYouExpanded((value) => !value)}
                  type="button"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    About you
                  </p>
                </button>
                <button
                  aria-label="About these details"
                  className="inline-grid h-4 w-4 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
                  type="button"
                >
                  <Info aria-hidden="true" className="h-3 w-3" />
                </button>
                <span
                  className="pointer-events-none invisible absolute left-0 top-6 z-20 w-full rounded-lg border bg-popover px-2.5 py-2 text-[10px] leading-4 text-popover-foreground opacity-0 shadow-xl transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                  role="tooltip"
                >
                  From your browser and network. May not be accurate.
                </span>
              </div>
              <button
                aria-expanded={aboutYouExpanded}
                className="text-muted-foreground"
                onClick={() => setAboutYouExpanded((value) => !value)}
                type="button"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 transition-transform ${
                    aboutYouExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <dl className="mt-2 space-y-1.5 rounded-xl border bg-background/50 p-3">
              <InfoRow
                label="IP address"
                value={metaText(meta?.ip ?? "")}
              />
              <InfoRow
                label="Internet provider"
                value={metaText(
                  meta ? [meta.isp, meta.asn].filter(Boolean).join(" · ") : "",
                )}
              />
              <InfoRow
                label="Approx. location"
                value={metaText(
                  meta ? [meta.city, meta.country].filter(Boolean).join(", ") : "",
                )}
              />
              {aboutYouExpanded && (
                <>
                  <InfoRow label="Browser" value={visitor?.browser ?? "—"} />
                  <InfoRow label="System" value={visitor?.os ?? "—"} />
                  <InfoRow label="Language" value={visitor?.language ?? "—"} />
                  <InfoRow label="Time zone" value={visitor?.timezone ?? "—"} />
                  <InfoRow label="Screen" value={visitor?.screen ?? "—"} />
                  <InfoRow label="CPU threads" value={visitor?.cores ?? "—"} />
                  <InfoRow label="Connection" value={visitor?.connection ?? "—"} />
                </>
              )}
            </dl>
            {!aboutYouExpanded && (
              <button
                className="mt-2 text-[11px] font-medium text-primary hover:underline"
                onClick={() => setAboutYouExpanded(true)}
                type="button"
              >
                Show more
              </button>
            )}
          </div>
        </div>
      )}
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
  const canSubmit = email.trim().length > 0 && !busy;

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
                const form = (e.currentTarget.closest('[role="dialog"]') as HTMLElement | null)?.querySelector('form');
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
        className="touch-target relative grid h-7 w-7 place-items-center rounded-full border border-border/50 bg-background/50 text-foreground backdrop-blur transition-colors hover:border-primary/40"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <UserRound aria-hidden="true" className="h-3.5 w-3.5" />
        {session && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-background bg-emerald-500" />
        )}
      </button>

      {open && (
        <div className="fixed right-2 top-12 z-[960] w-56 max-w-[calc(100vw-1rem)] rounded-xl border border-border/60 bg-popover/95 p-1.5 text-popover-foreground shadow-2xl backdrop-blur-xl">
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

interface MenubarProps {
  data: PortfolioData;
  onOpenAbout: () => void;
}

export function Menubar({ data, onOpenAbout }: MenubarProps) {

  return (
    <header className="fixed inset-x-0 top-0 z-[900] flex h-10 items-center justify-between gap-2 border-b border-border/40 bg-background/40 px-2 backdrop-blur-2xl sm:px-3">
      <NamePill data={data} onOpenAbout={onOpenAbout} />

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
