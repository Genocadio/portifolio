"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  BriefcaseBusiness,
  FileUp,
  FolderKanban,
  Github,
  LogOut,
  MessageSquare,
  Save,
  Settings2,
  Sparkles,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  coercePortfolioData,
  initialPortfolioData,
  normalizePortfolioData,
  type ChatProvider,
  type PortfolioData,
} from "../data";
import { importPortfolioFile } from "@/lib/portfolio-import";
import { formatPeriod, parsePeriod } from "@/lib/experience-period";
import {
  fetchPublicRepositories,
  repositoryToProject,
  type GitHubRepository,
} from "@/lib/github-import";

const sections = [
  { key: "profile", label: "Profile", description: "Name, bio, contact, socials", icon: UserRound, group: "Content" },
  { key: "skills", label: "Skills", description: "Technologies and levels", icon: Sparkles, group: "Content" },
  { key: "services", label: "Services", description: "What you offer", icon: Wrench, group: "Content" },
  { key: "experience", label: "Experience", description: "Work and education", icon: BriefcaseBusiness, group: "Content" },
  { key: "projects", label: "Projects", description: "Featured and additional work", icon: FolderKanban, group: "Content" },
  { key: "chat", label: "AI chat", description: "Assistant visibility and provider", icon: Bot, group: "System" },
  { key: "messages", label: "Messages", description: "Contact form inbox", icon: MessageSquare, group: "System" },
] as const;

type SectionKey = (typeof sections)[number]["key"];
type ContentSectionKey = Exclude<SectionKey, "messages" | "chat">;

const providerOptions: { id: ChatProvider; label: string; keyName: string }[] = [
  { id: "openai", label: "OpenAI", keyName: "OPENAI_API_KEY" },
  { id: "anthropic", label: "Claude (Anthropic)", keyName: "ANTHROPIC_API_KEY" },
  { id: "gemini", label: "Gemini (Google)", keyName: "GEMINI_API_KEY" },
];

type ContactMessage = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  read: boolean
  created_at: string
}
type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function labelFor(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (character) => character.toUpperCase());
}

function blankLike(value: unknown): unknown {
  if (Array.isArray(value)) return [];
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, blankLike(child)]),
    );
  }
  return typeof value === "boolean" ? false : "";
}

function templateFor(path: string[]) {
  const normalizedPath = path.filter((part) => !/^\d+$/.test(part));
  let value: unknown = initialPortfolioData;

  for (const part of normalizedPath) {
    if (Array.isArray(value)) value = value[0];
    if (isRecord(value)) value = value[part];
    else return undefined;
  }

  return Array.isArray(value) ? value[0] : value;
}

function emptyArrayItem(path: string[]) {
  switch (path.at(-1)) {
    case "socialLinks":
      return { platform: "", url: "" };
    case "contactMethods":
      return { label: "", type: "other", value: "" };
    default:
      return "";
  }
}

function DatePeriodEditor({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const { start, end, current } = parsePeriod(value)
  const updatePeriod = (nextStart: string, nextEnd: string, nextCurrent: boolean) =>
    onChange(formatPeriod(nextStart, nextEnd, nextCurrent))

  return (
    <fieldset className="space-y-3 rounded-lg border p-3 sm:col-span-2">
      <legend className="px-2 text-sm font-medium">Period</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          Start month
          <Input
            type="month"
            value={start}
            onChange={(event) => updatePeriod(event.target.value, end, current)}
          />
        </label>
        <label className="space-y-2 text-sm font-medium">
          End month
          <Input
            disabled={current}
            type="month"
            value={end}
            onChange={(event) => updatePeriod(start, event.target.value, current)}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          checked={current}
          onChange={(event) => updatePeriod(start, end, event.target.checked)}
          type="checkbox"
        />
        Ongoing
      </label>
    </fieldset>
  )
}

function UploadFieldButton({
  accept,
  onUpload,
}: {
  accept: string
  onUpload: (file: File) => Promise<string>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        accept={accept}
        className="sr-only"
        ref={inputRef}
        type="file"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (!file) return
          setUploading(true)
          setError("")
          try {
            await onUpload(file)
          } catch (uploadError) {
            setError(uploadError instanceof Error ? uploadError.message : "Upload failed.")
          } finally {
            setUploading(false)
          }
        }}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        <FileUp aria-hidden="true" className="h-3.5 w-3.5" />
        {uploading ? "Uploading…" : "Upload file"}
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  )
}

function DataEditor({
  label,
  path,
  value,
  onChange,
  onUploadFile,
}: {
  label: string;
  path: string[];
  value: unknown;
  onChange: (value: unknown) => void;
  onUploadFile?: (file: File) => Promise<string>;
}) {
  if (Array.isArray(value)) {
    const itemTemplate = templateFor(path);
    return (
      <fieldset className="space-y-3 rounded-lg border p-3 sm:p-4">
        <legend className="px-2 text-sm font-semibold">{label}</legend>
        {value.length === 0 && (
          <p className="text-sm text-muted-foreground">No items yet.</p>
        )}
        {value.map((item, index) => (
          <div className="rounded-md border bg-muted/20 p-3 sm:p-4" key={index}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-sm font-medium">
                {label.replace(/s$/, "")} {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() =>
                  onChange(value.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                <Trash2 aria-hidden="true" className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">Remove</span>
              </Button>
            </div>
            <DataEditor
              label={label}
              path={[...path, String(index)]}
              value={item}
              onUploadFile={onUploadFile}
              onChange={(updated) =>
                onChange(
                  value.map((current, itemIndex) =>
                    itemIndex === index ? updated : current,
                  ),
                )
              }
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() =>
            onChange([
              ...value,
              itemTemplate === undefined
                ? emptyArrayItem(path)
                : blankLike(itemTemplate),
            ])
          }
        >
          Add {label.replace(/s$/, "")}
        </Button>
      </fieldset>
    );
  }

  if (isRecord(value)) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.entries(value)
          .filter(([key]) => key !== "icon" && key !== "position")
          .map(([key, child]) => (
          <div
            className={isRecord(child) || Array.isArray(child) ? "sm:col-span-2" : ""}
            key={key}
          >
            <DataEditor
              label={labelFor(key)}
              path={[...path, key]}
              value={child}
              onUploadFile={onUploadFile}
              onChange={(updated) => onChange({ ...value, [key]: updated })}
            />
          </div>
          ))}
      </div>
    );
  }

  if (path.at(-1) === "period") {
    return (
      <DatePeriodEditor
        value={String(value ?? "")}
        onChange={onChange}
      />
    )
  }

  const fieldId = `field-${path.join("-")}`;
  const isMultiline =
    /description|about|features|skills|frontend|backend|services/i.test(label) ||
    (typeof value === "string" && value.length > 100);
  const lastKey = path.at(-1);
  const isUploadable = Boolean(onUploadFile) && (lastKey === "src" || lastKey === "resumeUrl");
  const uploadAccept = lastKey === "resumeUrl" ? ".pdf,.doc,.docx" : "image/*";

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor={fieldId}>
        {label}
      </label>
      {isMultiline ? (
        <Textarea
          id={fieldId}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          rows={3}
        />
      ) : (
        <Input
          id={fieldId}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {isUploadable && onUploadFile && (
        <UploadFieldButton
          accept={uploadAccept}
          onUpload={async (file) => {
            const url = await onUploadFile(file)
            onChange(url)
            return url
          }}
        />
      )}
    </div>
  );
}

export function AdminDashboard() {
  const configured = isSupabaseConfigured();
  const supabase = useMemo(
    () => (configured ? getSupabaseClient() : null),
    [configured],
  );
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [portfolio, setPortfolio] = useState<PortfolioData>(initialPortfolioData);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const [activeSection, setActiveSection] = useState<SectionKey>("profile");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [githubUsername, setGithubUsername] = useState("");
  const [githubRepositories, setGithubRepositories] = useState<GitHubRepository[]>([]);
  const [selectedRepositoryIds, setSelectedRepositoryIds] = useState<number[]>([]);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubStatus, setGithubStatus] = useState("");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesStatus, setMessagesStatus] = useState("");
  const [keyStatus, setKeyStatus] = useState<Record<ChatProvider, boolean> | null>(null);
  const [keyStatusLoading, setKeyStatusLoading] = useState(false);
  const [testingProvider, setTestingProvider] = useState(false);
  const [testStatus, setTestStatus] = useState("");

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setStatus(error.message);
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "SIGNED_IN") setStatus("");
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !session) return;

    if (session.user.app_metadata.role !== "admin") {
      void supabase.auth.signOut();
      setSession(null);
      setStatus("Invalid login. You can continue as guest.");
      return;
    }

    let active = true;
    supabase
      .from("portfolio_content")
      .select("content")
      .eq("id", "main")
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setStatus(`Could not load saved content: ${error.message}`);
          return;
        }
        if (data?.content) {
          const coerced = coercePortfolioData(data.content);
          if (!coerced) {
            setStatus("The saved portfolio record has an invalid content shape.");
            return;
          }
          setPortfolio(normalizePortfolioData(coerced));
        }
      });

    return () => {
      active = false;
    };
  }, [session, supabase]);

  const isAdmin = session?.user.app_metadata.role === "admin";

  async function loadMessages() {
    if (!supabase || !isAdmin) return;
    setMessagesLoading(true);
    setMessagesStatus("");
    const { data, error } = await supabase
      .from("contact_messages")
      .select("id,name,email,subject,message,read,created_at")
      .order("created_at", { ascending: false });
    setMessagesLoading(false);
    if (error) {
      setMessagesStatus(
        error.code === "PGRST205"
          ? "The contact_messages table is missing. Run supabase/schema.sql again in Supabase."
          : `Could not load messages: ${error.message}`,
      );
      return;
    }
    setMessages((data ?? []) as ContactMessage[]);
  }

  async function setMessageRead(id: string, read: boolean) {
    if (!supabase) return;
    const { error } = await supabase.from("contact_messages").update({ read }).eq("id", id);
    if (error) {
      setMessagesStatus(`Could not update the message: ${error.message}`);
      return;
    }
    setMessages((current) =>
      current.map((message) => (message.id === id ? { ...message, read } : message)),
    );
  }

  async function deleteMessage(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) {
      setMessagesStatus(`Could not delete the message: ${error.message}`);
      return;
    }
    setMessages((current) => current.filter((message) => message.id !== id));
  }

  async function uploadPortfolioFile(file: File) {
    if (!supabase) throw new Error("Supabase is not connected.");
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
    const filePath = `${Date.now()}-${safeName}`;
    const { error } = await supabase.storage
      .from("portfolio")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });
    if (error) {
      throw new Error(
        error.message.includes("Bucket not found")
          ? "The portfolio storage bucket is missing. Run supabase/schema.sql again in Supabase."
          : error.message,
      );
    }
    return supabase.storage.from("portfolio").getPublicUrl(filePath).data.publicUrl;
  }

  async function loadChatStatus() {
    setKeyStatusLoading(true);
    try {
      const response = await fetch("/api/chat/status");
      const result = (await response.json()) as {
        providers?: Record<ChatProvider, boolean>;
      };
      setKeyStatus(
        result.providers ?? { openai: false, anthropic: false, gemini: false },
      );
    } catch {
      setKeyStatus(null);
    } finally {
      setKeyStatusLoading(false);
    }
  }

  async function testChatProvider() {
    const provider = portfolio.chat?.provider ?? "openai";
    setTestingProvider(true);
    setTestStatus("");
    try {
      const response = await fetch("/api/chat/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; error?: string }
        | null;
      setTestStatus(result?.message ?? result?.error ?? "Could not test the key.");
    } catch {
      setTestStatus("Could not reach the server to test the key.");
    } finally {
      setTestingProvider(false);
    }
  }

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setStatus("");
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus("Invalid login.");
      setSubmitting(false);
      return;
    }
    if (data.session?.user.app_metadata.role !== "admin") {
      await supabase.auth.signOut();
      setSession(null);
      setPassword("");
      setStatus("Invalid login. You can continue as guest.");
      setSubmitting(false);
      return;
    }
    setPassword("");
    setSubmitting(false);
  }

  async function savePortfolio() {
    if (!supabase || !isAdmin) return;
    setSaving(true);
    setStatus("");
    const { error } = await supabase.from("portfolio_content").upsert({
      id: "main",
      content: portfolio,
      published: true,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    setStatus(error ? `Could not save: ${error.message}` : "Saved and published.");
  }

  async function importFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setStatus("");
    try {
      const result = await importPortfolioFile(file, portfolio);
      setPortfolio(normalizePortfolioData(result.portfolio));
      setActiveSection("profile");
      setStatus(`${result.summary} Review the draft, then save to publish it. The file was processed in your browser.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not import this file.");
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  }

  async function loadGitHubRepositories(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGithubLoading(true);
    setGithubStatus("");
    setSelectedRepositoryIds([]);

    try {
      const repositories = await fetchPublicRepositories(githubUsername);
      setGithubRepositories(repositories);
      setGithubStatus(
        repositories.length
          ? `Found ${repositories.length} public repositories. Select which ones to import.`
          : "No public repositories were found for this account.",
      );
    } catch (error) {
      setGithubRepositories([]);
      setGithubStatus(
        error instanceof Error ? error.message : "Could not load GitHub repositories.",
      );
    } finally {
      setGithubLoading(false);
    }
  }

  function addGitHubRepositories(target: "featured" | "additional") {
    const selected = githubRepositories.filter((repository) =>
      selectedRepositoryIds.includes(repository.id),
    );
    if (!selected.length) {
      setGithubStatus("Select at least one repository to import.");
      return;
    }

    const existingUrls = new Set([
      ...portfolio.projects.featured.map((project) => project.links.source),
      ...portfolio.projects.additional.map((project) => project.links.source),
    ]);
    const additions = selected
      .filter((repository) => !existingUrls.has(repository.html_url))
      .map(repositoryToProject);
    const skipped = selected.length - additions.length;

    if (additions.length) {
      setPortfolio((current) => ({
        ...current,
        projects: {
          ...current.projects,
          [target]: [...current.projects[target], ...additions],
        },
      }));
      setActiveSection("projects");
    }

    setSelectedRepositoryIds([]);
    setGithubStatus(
      additions.length
        ? `Added ${additions.length} ${target} project${additions.length === 1 ? "" : "s"} to the draft${skipped ? `; skipped ${skipped} already added` : ""}. Review and save to publish.`
        : "Those repositories are already in your portfolio.",
    );
  }

  if (!configured) {
    return (
      <main className="container mx-auto max-w-2xl px-4 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Setup required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              This site is not connected to its content service yet.
            </p>
            <Button asChild variant="outline">
              <Link href="/">Back to portfolio</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (loading) {
    return <main className="min-h-screen flex items-center justify-center px-4 py-16 text-sm text-muted-foreground">Loading…</main>;
  }

  if (!session) {
    const day = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: false });
    const avatarSrc = portfolio.profile.avatar?.src;
    const canSubmit = email.trim().length > 0 && !submitting;

    return (
      <main className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#5a86b8_0%,#93b2ce_30%,#d9b89a_62%,#8d7267_100%)] text-white select-none">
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
                  <label className="sr-only" htmlFor="login-name">Name</label>
                  <input
                    autoComplete="username"
                    id="login-name"
                    className="h-9 w-full rounded-lg border border-white/25 bg-white/20 px-3 text-[13px] text-white placeholder:text-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)] backdrop-blur-md outline-none focus:border-white/55 focus:bg-white/25"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Name"
                    required
                    type="text"
                    value={email}
                  />
                </div>
                <div>
                  <label className="sr-only" htmlFor="login-password">Enter Password</label>
                  <input
                    autoComplete="current-password"
                    id="login-password"
                    className="h-9 w-full rounded-lg border border-white/25 bg-white/20 px-3 text-[13px] text-white placeholder:text-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)] backdrop-blur-md outline-none focus:border-white/55 focus:bg-white/25"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter Password"
                    required
                    type="password"
                    value={password}
                  />
                </div>
                <div className="min-h-[20px] pt-1 text-center">
                  {status ? (
                    <p role="status" className="text-[13px] text-white/95 drop-shadow">{status}</p>
                  ) : submitting ? (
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
                  const form = (e.currentTarget.closest('main') as HTMLElement | null)?.querySelector('form');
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
              <Link href="/" className="group flex flex-col items-center gap-2 text-white/90 hover:text-white">
                <div className="h-10 w-10 rounded-full bg-white/20 ring-1 ring-white/25 backdrop-blur-md group-hover:bg-white/30 transition-colors animate-[guest-wiggle_2.2s_ease-in-out_infinite] overflow-hidden flex items-center justify-center">
                  {avatarSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarSrc} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21a8 8 0 0 0-16 0" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  )}
                </div>
                <span className="text-[11px] font-medium drop-shadow">Guest</span>
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  const section = sections.find((item) => item.key === activeSection)!;
  const navGroups = ["Content", "System"] as const;
  const unreadCount = messages.filter((m) => !m.read).length;
  const sectionStatus =
    section.key === "messages"
      ? messagesStatus
      : section.key === "chat"
        ? testStatus || status
        : status;

  return (
    <main className="min-h-screen bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="mb-6 flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Link className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" href="/">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to site
            </Link>
            <div className="flex items-center gap-3">
              <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
                <Settings2 aria-hidden="true" className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">Manage your portfolio content and site settings.</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span className="mr-1 hidden text-sm text-muted-foreground md:inline">{session.user.email}</span>
            <input
              accept=".csv,.docx,.json,.md,.pdf,.txt,.zip"
              className="sr-only"
              onChange={(event) => void importFile(event)}
              ref={importInputRef}
              type="file"
            />
            <Button disabled={importing} onClick={() => importInputRef.current?.click()} size="sm" variant="outline">
              <FileUp aria-hidden="true" className="h-4 w-4" />
              {importing ? "Importing…" : "Import"}
            </Button>
            <Button disabled={saving} onClick={() => void savePortfolio()} size="sm">
              <Save aria-hidden="true" className="h-4 w-4" /> {saving ? "Saving…" : "Save & publish"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void supabase?.auth.signOut()}>
              <LogOut aria-hidden="true" className="h-4 w-4" /> Log out
            </Button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <nav aria-label="Settings sections" className="rounded-xl border bg-background p-2">
              <div className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {navGroups.map((group) => (
                  <div key={group} className="flex gap-1 lg:flex-col">
                    <p className="hidden px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:block">
                      {group}
                    </p>
                    {sections.filter((s) => s.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-current={active ? "page" : undefined}
                          onClick={() => {
                            setActiveSection(item.key);
                            if (item.key === "messages") void loadMessages();
                            if (item.key === "chat") void loadChatStatus();
                          }}
                          className={`flex min-w-[140px] items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full ${
                            active
                              ? "bg-primary/10 text-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${active ? "text-primary" : ""}`} />
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm ${active ? "font-medium" : ""}`}>{item.label}</span>
                            <span className="hidden text-xs text-muted-foreground lg:block">{item.description}</span>
                          </span>
                          {item.key === "messages" && unreadCount > 0 && (
                            <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-medium leading-none text-primary-foreground">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </nav>
          </aside>

          <div className="min-w-0 space-y-6">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">{section.label}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>
            </div>

            {section.key !== "chat" && section.key !== "messages" && sectionStatus && (
              <p role="status" className="rounded-lg border bg-background p-3 text-sm">
                {sectionStatus}
              </p>
            )}

            {section.key === "chat" ? (
              <div className="space-y-6">
                {sectionStatus && (
                  <p role="status" className="rounded-lg border bg-background p-3 text-sm">
                    {sectionStatus}
                  </p>
                )}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Visibility</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <label className="flex items-start justify-between gap-4">
                      <span>
                        <span className="block text-sm font-medium">Show AI chat on portfolio</span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          When off, the chat is hidden. It also stays hidden if the selected provider key is missing on the server.
                        </span>
                      </span>
                      <input
                        checked={portfolio.chat?.enabled ?? false}
                        className="mt-1 h-4 w-4"
                        onChange={(event) =>
                          setPortfolio((current) => ({
                            ...current,
                            chat: { enabled: event.target.checked, provider: current.chat?.provider ?? "openai" },
                          }))
                        }
                        type="checkbox"
                      />
                    </label>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Provider</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium" htmlFor="chat-provider">Active provider</label>
                      <select
                        className="h-10 w-full max-w-md rounded-md border border-input bg-background px-3 text-sm"
                        id="chat-provider"
                        onChange={(event) =>
                          setPortfolio((current) => ({
                            ...current,
                            chat: { enabled: current.chat?.enabled ?? false, provider: event.target.value as ChatProvider },
                          }))
                        }
                        value={portfolio.chat?.provider ?? "openai"}
                      >
                        {providerOptions.map((option) => (
                          <option key={option.id} value={option.id}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="rounded-lg border bg-muted/30 p-4">
                      <p className="text-sm font-medium">Server API keys</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Keys stay on the server. Add the key to <code>.env.local</code> and restart the app. Keys are never stored in portfolio content.
                      </p>
                      <ul className="mt-4 divide-y">
                        {providerOptions.map((option) => (
                          <li className="flex items-center justify-between gap-3 py-2.5 text-sm" key={option.id}>
                            <span className="min-w-0">
                              <span className="font-medium">{option.label}</span>{" "}
                              <code className="text-xs text-muted-foreground">{option.keyName}</code>
                            </span>
                            <span className={keyStatus ? (keyStatus[option.id] ? "text-emerald-600 dark:text-emerald-400" : "text-destructive") : "text-muted-foreground"}>
                              {keyStatusLoading && !keyStatus ? "Checking…" : keyStatus ? (keyStatus[option.id] ? "Configured" : "Missing") : "Not checked"}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Button disabled={testingProvider} onClick={() => void testChatProvider()} size="sm" type="button" variant="outline">
                          <Bot aria-hidden="true" className="h-4 w-4" />
                          {testingProvider ? "Testing…" : "Test selected key"}
                        </Button>
                        {testStatus && <span className="text-sm text-muted-foreground" role="status">{testStatus}</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-center justify-end gap-3 border-t pt-4">
                  <p className="mr-auto text-sm text-muted-foreground">Changes apply after save and reload.</p>
                  <Button disabled={saving} onClick={() => void savePortfolio()}>
                    <Save aria-hidden="true" className="h-4 w-4" /> {saving ? "Saving…" : "Save & publish"}
                  </Button>
                </div>
              </div>
            ) : section.key === "messages" ? (
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 gap-4">
                  <div>
                    <CardTitle className="text-base">Inbox</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">Messages sent from the public contact form.</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" disabled={messagesLoading} onClick={() => void loadMessages()}>
                    {messagesLoading ? "Loading…" : "Refresh"}
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {messagesStatus && <p role="status" className="rounded-lg border bg-muted/30 p-3 text-sm">{messagesStatus}</p>}
                  {messages.length === 0 && !messagesLoading && !messagesStatus && (
                    <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">No messages yet.</div>
                  )}
                  {messages.map((message) => (
                    <div key={message.id} className={`space-y-3 rounded-lg border p-4 ${message.read ? "bg-muted/20" : "bg-background"}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{message.subject || "(No subject)"}</p>
                            {!message.read && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">New</span>}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {message.name} · <a className="underline underline-offset-2" href={`mailto:${message.email}`}>{message.email}</a>
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{new Date(message.created_at).toLocaleString()}</p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => void setMessageRead(message.id, !message.read)}>
                            {message.read ? "Mark unread" : "Mark read"}
                          </Button>
                          <Button type="button" variant="ghost" size="sm" aria-label="Delete message" onClick={() => void deleteMessage(message.id)}>
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/90">{message.message}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <DataEditor
                      label={section.label}
                      path={[section.key]}
                      value={portfolio[section.key as ContentSectionKey]}
                      onUploadFile={uploadPortfolioFile}
                      onChange={(updated) =>
                        setPortfolio((current) => ({
                          ...current,
                          [section.key as ContentSectionKey]: updated,
                        }))
                      }
                    />
                  </CardContent>
                </Card>
                <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t bg-muted/30 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:py-0 sm:pt-4 sm:backdrop-blur-none">
                  <p className="mr-auto hidden text-sm text-muted-foreground sm:block">Review changes, then publish.</p>
                  <Button className="w-full sm:w-auto" disabled={saving} onClick={() => void savePortfolio()}>
                    <Save aria-hidden="true" className="h-4 w-4" /> {saving ? "Saving…" : "Save & publish"}
                  </Button>
                </div>
              </>
            )}

            {section.key === "projects" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Github aria-hidden="true" className="h-4 w-4" />
                    Import from GitHub
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">Load public repositories and add them as draft projects.</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form className="flex flex-col gap-2 sm:flex-row" onSubmit={loadGitHubRepositories}>
                    <Input
                      aria-label="GitHub username or profile URL"
                      onChange={(event) => setGithubUsername(event.target.value)}
                      placeholder="username or https://github.com/username"
                      value={githubUsername}
                    />
                    <Button disabled={githubLoading || !githubUsername.trim()} type="submit" variant="outline">
                      {githubLoading ? "Loading…" : "Load repositories"}
                    </Button>
                  </form>
                  {githubStatus && <p className="text-sm text-muted-foreground" role="status">{githubStatus}</p>}
                  {githubRepositories.length > 0 && (
                    <>
                      <div className="max-h-80 space-y-2 overflow-y-auto rounded-lg border p-2">
                        {githubRepositories.map((repository) => (
                          <label className="flex cursor-pointer items-start gap-3 rounded-md p-2 hover:bg-muted/50" key={repository.id}>
                            <input
                              checked={selectedRepositoryIds.includes(repository.id)}
                              className="mt-1"
                              onChange={(event) =>
                                setSelectedRepositoryIds((current) =>
                                  event.target.checked ? [...current, repository.id] : current.filter((id) => id !== repository.id),
                                )
                              }
                              type="checkbox"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="text-sm font-medium">{repository.name}</span>
                                {repository.language && <span className="text-xs text-muted-foreground">{repository.language}</span>}
                                <span className="text-xs text-muted-foreground">★ {repository.stargazers_count}</span>
                                {repository.fork && <span className="text-xs text-muted-foreground">Fork</span>}
                              </span>
                              <span className="mt-1 block text-sm text-muted-foreground">{repository.description || "No description"}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button disabled={!selectedRepositoryIds.length} onClick={() => addGitHubRepositories("featured")} type="button" size="sm">Add to featured</Button>
                        <Button disabled={!selectedRepositoryIds.length} onClick={() => addGitHubRepositories("additional")} type="button" variant="outline" size="sm">Add to additional</Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
