"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Inbox,
  Mail,
  PenLine,
  Reply,
  Send,
  Trash2,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const ACCOUNT_KEY = "portfolio-mail-account";
const SENT_KEY = "portfolio-mail-sent";
const READ_KEY = "portfolio-mail-read";

type Account = { name: string; email: string };

type InboxMessage = {
  id: string;
  fromName: string;
  fromEmail: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  date: string;
};

type SentMessage = {
  id: string;
  fromName: string;
  fromEmail: string;
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
  date: string;
};

type View = "inbox" | "inbox-read" | "sent" | "sent-read" | "compose";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadAccount(): Account | null {
  try {
    const raw = window.localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Account>;
    if (typeof parsed.email === "string" && EMAIL_RE.test(parsed.email)) {
      return { name: typeof parsed.name === "string" ? parsed.name : "", email: parsed.email };
    }
  } catch {
    // Ignore storage errors.
  }
  return null;
}

function loadSent(): SentMessage[] {
  try {
    const raw = window.localStorage.getItem(SENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SentMessage[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore storage errors.
  }
  return [];
}

function loadReadIds(): string[] {
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore storage errors.
  }
  return [];
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { day: "numeric", month: "short" });
}

function initialOf(value: string) {
  const clean = value.trim();
  return clean ? clean[0].toUpperCase() : "?";
}

interface MailAppProps {
  data: PortfolioData;
  composeSignal?: string;
}

export function MailApp({ data, composeSignal }: MailAppProps) {
  const ownerName = data.profile.name;
  const ownerEmail = data.profile.contact.email.trim();
  const { profile } = data;

  const [loaded, setLoaded] = useState(false);
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [sent, setSent] = useState<SentMessage[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [view, setView] = useState<View>("compose");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lastSignal = useRef<string>("");

  useEffect(() => {
    const saved = loadAccount();
    if (saved) {
      setFromName(saved.name);
      setFromEmail(saved.email);
      setView("inbox");
    }
    setSent(loadSent());
    setReadIds(loadReadIds());
    setLoaded(true);
  }, []);

  const account = useMemo<Account | null>(() => {
    const email = fromEmail.trim();
    return EMAIL_RE.test(email) ? { name: fromName.trim(), email } : null;
  }, [fromEmail, fromName]);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (account) {
        window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
      } else {
        window.localStorage.removeItem(ACCOUNT_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
  }, [account, loaded]);

  const inbox = useMemo<InboxMessage[]>(() => {
    if (!account) return [];
    const toName = account.name || account.email.split("@")[0];
    const now = Date.now();
    const intro = profile.description || profile.about || "Welcome to my portfolio.";
    const availability = profile.facts.availability;
    const lines = [
      `Hi ${toName},`,
      "",
      "Welcome to my desktop. This mailbox is part of my portfolio, so you can write to me from here.",
      "",
      intro,
      "",
      "Press Reply to write back. I will get your message by email.",
      "",
      `— ${ownerName}${profile.location ? `, ${profile.location}` : ""}`,
    ];
    const second = [
      `Hi ${toName},`,
      "",
      availability
        ? `A quick note about work: ${availability}.`
        : "A quick note about work: I am open to new projects.",
      "",
      ...(ownerEmail ? [`Email: ${ownerEmail}`] : []),
      ...(profile.contact.phone ? [`Phone: ${profile.contact.phone}`] : []),
      ...(profile.contact.location ? [`Location: ${profile.contact.location}`] : []),
      "",
      "Send me a message with your idea, and I will get back to you.",
      "",
      `— ${ownerName}`,
    ];
    return [
      {
        id: "welcome",
        fromName: ownerName,
        fromEmail: ownerEmail,
        toName,
        toEmail: account.email,
        subject: "Welcome to my desktop",
        body: lines.join("\n"),
        date: new Date(now - 1000 * 60 * 60 * 24 * 3).toISOString(),
      },
      {
        id: "work-together",
        fromName: ownerName,
        fromEmail: ownerEmail,
        toName,
        toEmail: account.email,
        subject: "Let's work together",
        body: second.join("\n"),
        date: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
      },
    ];
  }, [account, ownerEmail, ownerName, profile.about, profile.contact.location, profile.contact.phone, profile.description, profile.facts.availability]);

  const accountName = account ? account.name || account.email.split("@")[0] : "";

  const unreadCount = inbox.filter(
    (item) => (item.id === "welcome" || item.id === "work-together") && !readIds.includes(item.id),
  ).length;

  const startCompose = useCallback((presetSubject = "") => {
    setSubject(presetSubject);
    setMessage("");
    setError("");
    setNotice("");
    setActiveId(null);
    setView("compose");
  }, []);

  useEffect(() => {
    const signal = composeSignal ?? "";
    if (!signal || signal === lastSignal.current) return;
    if (!loaded) return;
    lastSignal.current = signal;
    setError("");
    setNotice("");
    setActiveId(null);
    setSubject("");
    setMessage("");
    setView("compose");
  }, [composeSignal, loaded]);

  const openInboxMessage = (item: InboxMessage) => {
    setActiveId(item.id);
    setView("inbox-read");
    setNotice("");
    if (!readIds.includes(item.id)) {
      const next = [...readIds, item.id];
      setReadIds(next);
      try {
        window.localStorage.setItem(READ_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
    }
  };

  const saveSent = (next: SentMessage[]) => {
    setSent(next);
    try {
      window.localStorage.setItem(SENT_KEY, JSON.stringify(next.slice(0, 50)));
    } catch {
      // Ignore storage errors.
    }
  };

  const deleteSent = (id: string) => {
    saveSent(sent.filter((item) => item.id !== id));
    setActiveId(null);
    setView("sent");
  };

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const cleanSubject = subject.trim() || "(no subject)";
    const cleanMessage = message.trim();
    setNotice("");
    if (!account) {
      setError("Add your email in the From field.");
      return;
    }
    if (!cleanMessage) {
      setError("Write a message first.");
      return;
    }
    if (!ownerEmail) {
      setError("No contact email is set yet. Use the email in the Contact folder.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: account.name || account.email.split("@")[0],
          email: account.email,
          subject: cleanSubject,
          message: cleanMessage,
          website: "",
        }),
      });
      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Could not send your message.");
      }
      const saved: SentMessage = {
        id: `sent-${Date.now()}`,
        fromName: accountName,
        fromEmail: account.email,
        toName: ownerName,
        toEmail: ownerEmail,
        subject: cleanSubject,
        body: cleanMessage,
        date: new Date().toISOString(),
      };
      saveSent([saved, ...sent]);
      setSubject("");
      setMessage("");
      setActiveId(saved.id);
      setView("sent-read");
      setNotice("Message sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  if (!loaded) {
    return <div className="h-full bg-background" />;
  }

  const activeInbox = inbox.find((item) => item.id === activeId) ?? null;
  const activeSent = sent.find((item) => item.id === activeId) ?? null;
  const mailtoHref = `mailto:${ownerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    `${message}${message ? "\n\n" : ""}— ${fromName.trim() || fromEmail.trim()}`,
  )}`;
  const sentList = sent;

  const sidebar = (
    <aside className="hidden w-44 shrink-0 flex-col border-r bg-muted/40 sm:flex">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow">
          <Mail aria-hidden="true" className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-bold tracking-tight">Mail</span>
      </div>
      {account && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-lg border bg-background/70 px-2 py-1.5">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
            {initialOf(account.name || account.email)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[11px] font-semibold">{accountName}</span>
            <span className="block truncate font-mono text-[9px] text-muted-foreground">
              {account.email}
            </span>
          </span>
        </div>
      )}
      <div className="space-y-0.5 px-2">
        <button
          className="flex w-full items-center gap-2 rounded-lg bg-primary px-2.5 py-2 text-left text-xs font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
          onClick={() => startCompose()}
          type="button"
        >
          <PenLine aria-hidden="true" className="h-3.5 w-3.5" />
          New message
        </button>
        {(
          [
            { id: "inbox" as const, label: "Inbox", icon: Inbox, count: unreadCount },
            { id: "sent" as const, label: "Sent", icon: Send, count: 0 },
          ]
        ).map((item) => {
          const active =
            view === item.id || (item.id === "inbox" ? view === "inbox-read" : view === "sent-read");
          return (
            <button
              aria-current={active ? "page" : undefined}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                active ? "bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-300" : "hover:bg-muted"
              }`}
              key={item.id}
              onClick={() => {
                setView(item.id);
                setActiveId(null);
                setNotice("");
              }}
              type="button"
            >
              <item.icon aria-hidden="true" className="h-3.5 w-3.5" />
              {item.label}
              {item.count > 0 && (
                <span className="ml-auto rounded-full bg-sky-500 px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );

  const folderTitle =
    view === "inbox" || view === "inbox-read"
      ? "Inbox"
      : view === "sent" || view === "sent-read"
        ? "Sent"
        : "New message";

  return (
    <div className="flex h-full min-h-0 bg-background text-sm">
      {sidebar}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Mobile folder tabs */}
        <div className="flex items-center gap-1 border-b bg-muted/40 px-2 py-1.5 sm:hidden">
          <button
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] ${
              view.startsWith("inbox") ? "bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-300" : ""
            }`}
            onClick={() => {
              setView("inbox");
              setActiveId(null);
            }}
            type="button"
          >
            <Inbox aria-hidden="true" className="h-3 w-3" /> Inbox
          </button>
          <button
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] ${
              view.startsWith("sent") ? "bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-300" : ""
            }`}
            onClick={() => {
              setView("sent");
              setActiveId(null);
            }}
            type="button"
          >
            <Send aria-hidden="true" className="h-3 w-3" /> Sent
          </button>
          <button
            className="ml-auto flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground"
            onClick={() => startCompose()}
            type="button"
          >
            <PenLine aria-hidden="true" className="h-3 w-3" /> Write
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-b bg-muted/60 px-3 py-2">
          {view === "inbox-read" || view === "sent-read" ? (
            <button
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              onClick={() => {
                setView(view === "inbox-read" ? "inbox" : "sent");
                setActiveId(null);
                setNotice("");
              }}
              type="button"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              {view === "inbox-read" ? "Inbox" : "Sent"}
            </button>
          ) : (
            <span className="text-xs font-semibold">{folderTitle}</span>
          )}
          {view === "inbox" && (
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              {inbox.length} {inbox.length === 1 ? "message" : "messages"}
            </span>
          )}
          {view === "sent" && (
            <span className="ml-auto font-mono text-[10px] text-muted-foreground">
              {sentList.length} {sentList.length === 1 ? "message" : "messages"}
            </span>
          )}
        </div>

        {notice && (
          <p
            className="shrink-0 border-b bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            role="status"
          >
            {notice}
          </p>
        )}

        {/* Inbox list */}
        {view === "inbox" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {inbox.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                <Inbox aria-hidden="true" className="h-7 w-7 text-muted-foreground" />
                <p className="text-xs font-medium">No messages yet</p>
                <button
                  className="text-[11px] font-medium text-sky-600 hover:underline dark:text-sky-400"
                  onClick={() => setView("compose")}
                  type="button"
                >
                  Write a message
                </button>
              </div>
            )}
            {inbox.map((item) => {
              const unread = !readIds.includes(item.id);
              return (
                <button
                  className="flex w-full items-start gap-2.5 border-b px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
                  key={item.id}
                  onClick={() => openInboxMessage(item)}
                  type="button"
                >
                  <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-bold text-white">
                    {initialOf(item.fromName)}
                    {unread && (
                      <span className="absolute -left-0.5 top-0 h-2 w-2 rounded-full border border-background bg-sky-500" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-xs ${unread ? "font-bold" : "font-medium"}`}>
                        {item.fromName || item.fromEmail}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {formatDate(item.date)}
                      </span>
                    </span>
                    <span className={`block truncate text-xs ${unread ? "font-semibold" : ""}`}>
                      {item.subject}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {item.body.split("\n").filter(Boolean).slice(1, 3).join(" ")}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Sent list */}
        {view === "sent" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {sentList.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
                <Send aria-hidden="true" className="h-7 w-7 text-muted-foreground" />
                <p className="text-xs font-medium">No sent messages</p>
                <p className="max-w-xs text-[11px] leading-5 text-muted-foreground">
                  Messages you send from this browser are saved here.
                </p>
              </div>
            ) : (
              sentList.map((item) => (
                <button
                  className="flex w-full items-start gap-2.5 border-b px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
                  key={item.id}
                  onClick={() => {
                    setActiveId(item.id);
                    setView("sent-read");
                    setNotice("");
                  }}
                  type="button"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <Send aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-medium">
                        To: {item.toName} &lt;{item.toEmail}&gt;
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {formatDate(item.date)}
                      </span>
                    </span>
                    <span className="block truncate text-xs font-semibold">{item.subject}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {item.body}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {/* Inbox reader */}
        {view === "inbox-read" && activeInbox && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            <h3 className="text-lg font-bold tracking-tight">{activeInbox.subject}</h3>
            <div className="mt-2 flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-xs font-bold text-white">
                {initialOf(activeInbox.fromName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">
                  {activeInbox.fromName}
                  {activeInbox.fromEmail ? ` <${activeInbox.fromEmail}>` : ""}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  To: {activeInbox.toName} &lt;{activeInbox.toEmail}&gt;
                </p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                {new Date(activeInbox.date).toLocaleDateString([], {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="mt-3 h-px bg-border" />
            <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-6">
              {activeInbox.body}
            </p>
            <div className="mt-5">
              <Button
                onClick={() => startCompose(`Re: ${activeInbox.subject}`)}
                size="sm"
                type="button"
                variant="outline"
              >
                <Reply aria-hidden="true" className="h-3.5 w-3.5" />
                Reply
              </Button>
            </div>
          </div>
        )}

        {/* Sent reader */}
        {view === "sent-read" && activeSent && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            <h3 className="text-lg font-bold tracking-tight">{activeSent.subject}</h3>
            <div className="mt-2 flex items-start gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <Send aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">
                  To: {activeSent.toName} &lt;{activeSent.toEmail}&gt;
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  From: {activeSent.fromName || activeSent.fromEmail}{" "}
                  {activeSent.fromEmail ? `<${activeSent.fromEmail}>` : ""}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                {new Date(activeSent.date).toLocaleDateString([], {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="mt-3 h-px bg-border" />
            <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-6">
              {activeSent.body}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                onClick={() => startCompose(`Re: ${activeSent.subject}`)}
                size="sm"
                type="button"
                variant="outline"
              >
                <Reply aria-hidden="true" className="h-3.5 w-3.5" />
                Write again
              </Button>
              <Button
                onClick={() => deleteSent(activeSent.id)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </div>
        )}

        {/* Compose */}
        {view === "compose" && (
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={send}>
            <div className="space-y-2 border-b px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-12 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  From
                </span>
                <Input
                  aria-label="Your name"
                  autoComplete="name"
                  className="h-8 min-w-0 flex-1 text-xs sm:max-w-[170px]"
                  maxLength={120}
                  onChange={(event) => {
                    setFromName(event.target.value);
                    setError("");
                  }}
                  placeholder="Your name"
                  value={fromName}
                />
                <Input
                  aria-label="Your email"
                  autoComplete="email"
                  className="h-8 min-w-0 flex-1 text-xs"
                  onChange={(event) => {
                    setFromEmail(event.target.value);
                    setError("");
                  }}
                  placeholder="you@example.com"
                  type="email"
                  value={fromEmail}
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-12 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  To
                </span>
                {ownerEmail ? (
                  <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    <span className="truncate">
                      {ownerName} &lt;{ownerEmail}&gt;
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] text-destructive">
                    No contact email is set in the portfolio data yet.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label
                  className="w-12 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
                  htmlFor="mail-subject"
                >
                  Subject
                </label>
                <Input
                  className="h-8 text-xs"
                  id="mail-subject"
                  maxLength={200}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Subject"
                  value={subject}
                />
              </div>
            </div>
            <label className="sr-only" htmlFor="mail-message">
              Message
            </label>
            <Textarea
              className="min-h-0 flex-1 resize-none rounded-none border-0 px-4 py-3 text-[13px] leading-6 shadow-none focus-visible:ring-0"
              id="mail-message"
              maxLength={4000}
              onChange={(event) => {
                setMessage(event.target.value);
                setError("");
              }}
              placeholder={`Write your message to ${ownerName}…`}
              value={message}
            />
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-muted/40 px-3 py-2 sm:px-4">
              <Button disabled={sending || !ownerEmail} size="sm" type="submit">
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
                {sending ? "Sending…" : "Send"}
              </Button>
              <Button asChild size="sm" type="button" variant="ghost">
                <a href={mailtoHref}>
                  Send with your mail app
                </a>
              </Button>
              {error && (
                <p className="min-w-0 flex-1 basis-full text-xs text-destructive sm:basis-auto" role="alert">
                  {error}
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
