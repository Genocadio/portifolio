"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Github,
  Globe,
  Link2,
  Mail,
  MapPin,
  Phone,
  Send,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isHttpUrl } from "@/components/desktop/icons";
import { SmartImage } from "@/components/desktop/apps";
import { buildRecents } from "@/components/desktop/recents";
import type { ViewerPayload } from "@/components/desktop/window";

export type ExplorerFolder =
  | "recents"
  | "about"
  | "skills"
  | "projects"
  | "experience"
  | "contact"
  | "resume"
  | "tools";

export const EXPLORER_META: Record<
  ExplorerFolder,
  { title: string; width: number; height: number; hint: string }
> = {
  recents: {
    title: "~/recents",
    width: 860,
    height: 600,
    hint: "Recent items from the portfolio data. Select one to open it, or pick a folder on the left.",
  },
  about: {
    title: "~/about",
    width: 820,
    height: 580,
    hint: "Select a file to read it in the document viewer, or open a link in the browser.",
  },
  skills: {
    title: "~/skills",
    width: 820,
    height: 580,
    hint: "Select a skill file to open it in the document viewer.",
  },
  projects: {
    title: "~/projects",
    width: 900,
    height: 620,
    hint: "Select a project to see its info. Web projects open in the browser. Other projects open in the document viewer.",
  },
  experience: {
    title: "~/experience",
    width: 820,
    height: 600,
    hint: "Select work.md or education.md to open it in the document viewer.",
  },
  contact: {
    title: "~/contact",
    width: 860,
    height: 600,
    hint: "Select contact details for info, open the message form, or open a link in the browser.",
  },
  resume: {
    title: "~/cv",
    width: 780,
    height: 600,
    hint: "Select cv.pdf to open it in the document viewer.",
  },
  tools: {
    title: "~/tools",
    width: 760,
    height: 520,
    hint: "Select a tool to run it.",
  },
};

type ExplorerAction = {
  label: string;
  icon: LucideIcon;
  run: () => void;
};

type ExplorerItem = {
  id: string;
  name: string;
  kind: string;
  description: string;
  icon: LucideIcon;
  preview?: string;
  tags?: string[];
  meta?: { label: string; value: string }[];
  onOpen?: () => void;
  openLabel?: string;
  href?: string;
  hrefLabel?: string;
  actions?: ExplorerAction[];
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function platformSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "") || "link";
}

function toneOf(icon: LucideIcon) {
  if (icon === FileText) return "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300";
  if (icon === Globe) return "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300";
  if (icon === Link2) return "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300";
  if (icon === Mail) return "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300";
  if (icon === Phone || icon === Send) {
    return "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300";
  }
  if (icon === MapPin || icon === FolderOpen) {
    return "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300";
  }
  if (icon === Github) return "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300";
  return "bg-muted text-muted-foreground";
}

function buildItems({
  folder,
  data,
  resumeHref,
  onOpenBrowser,
  onOpenViewer,
  onOpenPdf,
  onOpenMail,
  onOpenTool,
}: {
  folder: ExplorerFolder;
  data: PortfolioData;
  resumeHref: string;
  onOpenBrowser: (url: string, title?: string) => void;
  onOpenViewer: (viewer: ViewerPayload, title: string) => void;
  onOpenPdf: () => void;
  onOpenMail: () => void;
  onOpenTool: (tool: string) => void;
}): ExplorerItem[] {
  const { profile } = data;

  if (folder === "recents") {
    return buildRecents(data).map((entry) => {
      const target = entry.target;
      if (target.app === "browser") {
        return {
          id: entry.id,
          name: entry.name,
          kind: entry.kind,
          description: entry.detail,
          icon: Globe,
          meta: [{ label: "URL", value: target.url }],
          onOpen: () => onOpenBrowser(target.url, target.title),
          openLabel: "Open in browser",
        };
      }
      if (target.app === "viewer") {
        return {
          id: entry.id,
          name: entry.name,
          kind: entry.kind,
          description: entry.detail,
          icon: FileText,
          onOpen: () => onOpenViewer(target.viewer, target.title),
          openLabel: "Open in viewer",
        };
      }
      return {
        id: entry.id,
        name: entry.name,
        kind: entry.kind,
        description: entry.detail,
        icon: FileText,
        onOpen: onOpenPdf,
        openLabel: "Open in PDF viewer",
      };
    });
  }

  if (folder === "projects") {
    const projects = [
      ...data.projects.featured.map((project, index) => ({
        project,
        source: "featured" as const,
        index,
      })),
      ...data.projects.additional.map((project, index) => ({
        project,
        source: "additional" as const,
        index,
      })),
    ];

    return projects.map(({ project, source, index }) => {
      const view = isHttpUrl(project.links.view) ? project.links.view.trim() : "";
      const repo = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
      const isWeb = Boolean(view || repo);
      const viewer: ViewerPayload = { type: "project", source, index };
      const openDetails = () => onOpenViewer(viewer, project.title);
      const openSource = () => onOpenBrowser(repo, `${project.title} · GitHub`);

      const actions: ExplorerAction[] = [];
      if (view && repo) {
        actions.push({ label: "GitHub source", icon: Github, run: openSource });
      }
      if (isWeb) {
        actions.push({ label: "Project details", icon: FileText, run: openDetails });
      }

      return {
        id: `${source}-${index}`,
        name: `${slugify(project.title) || "project"}${view ? ".web" : repo ? ".git" : ".project"}`,
        kind: view ? "Web project" : repo ? "GitHub project" : "Local project",
        description: project.description || project.longDescription,
        icon: isWeb ? Globe : FileText,
        preview: project.images[0]?.src || undefined,
        tags: project.skills,
        meta: [
          { label: "Type", value: view ? "Web app" : repo ? "Code repository" : "Project" },
          ...(view ? [{ label: "Live URL", value: view }] : []),
          ...(repo ? [{ label: "GitHub", value: repo }] : []),
        ],
        onOpen: () => {
          if (view) onOpenBrowser(view, project.title);
          else if (repo) openSource();
          else openDetails();
        },
        openLabel: view ? "Open in browser" : repo ? "View on GitHub" : "Open details",
        actions,
      };
    });
  }

  if (folder === "about") {
    const items: ExplorerItem[] = [
      {
        id: "readme",
        name: "README.md",
        kind: "Markdown document",
        description: profile.description || profile.about,
        icon: FileText,
        tags: [profile.facts.experience, profile.facts.education, profile.facts.availability].filter(
          (fact) => fact.trim(),
        ),
        meta: [
          ...(profile.title ? [{ label: "Title", value: profile.title }] : []),
          ...(profile.location ? [{ label: "Location", value: profile.location }] : []),
        ],
        onOpen: () => onOpenViewer({ type: "about" }, "about.md"),
        openLabel: "Open in viewer",
      },
      {
        id: "profile",
        name: "profile.json",
        kind: "Profile data",
        description:
          [profile.title, profile.location, profile.facts.availability]
            .filter(Boolean)
            .join(" · ") || "Profile details",
        icon: FileText,
        meta: [
          ...(profile.title ? [{ label: "Title", value: profile.title }] : []),
          ...(profile.location ? [{ label: "Location", value: profile.location }] : []),
          { label: "Experience", value: profile.facts.experience || "—" },
          { label: "Education", value: profile.facts.education || "—" },
          { label: "Availability", value: profile.facts.availability || "—" },
        ],
      },
    ];

    profile.socialLinks
      .filter((link) => link.platform.trim() && isHttpUrl(link.url))
      .forEach((link, index) => {
        const url = link.url.trim();
        items.push({
          id: `social-${index}`,
          name: `${platformSlug(link.platform)}.url`,
          kind: "Web link",
          description: url,
          icon: Link2,
          meta: [{ label: "Opens in", value: "Browser window" }],
          onOpen: () => onOpenBrowser(url, link.platform),
          openLabel: "Open in browser",
        });
      });

    return items;
  }

  if (folder === "skills") {
    return data.skills.categories
      .map((category, index) => ({ category, index }))
      .filter(({ category }) => category.title.trim() && category.skills.length > 0)
      .map(({ category, index }) => ({
        id: `category-${index}`,
        name: `${slugify(category.title) || "skills"}.md`,
        kind: "Document",
        description: `${category.skills.length} skills in ${category.title}.`,
        icon: FileText,
        tags: category.skills.map((skill) => skill.name),
        meta: [{ label: "Category", value: category.title }],
        onOpen: () =>
          onOpenViewer({ type: "skills", categoryIndex: index }, category.title),
        openLabel: "Open in viewer",
      }));
  }

  if (folder === "experience") {
    const work = data.experience.work;
    const education = data.experience.education;
    return [
      {
        id: "work",
        name: "work.md",
        kind: "Document",
        description: work.length
          ? work.map((item) => `${item.role}${item.company ? ` at ${item.company}` : ""}`).join(" · ")
          : "No work experience yet.",
        icon: FileText,
        tags: work.map((item) => item.role).filter(Boolean),
        meta: [{ label: "Entries", value: String(work.length) }],
        onOpen: () => onOpenViewer({ type: "work" }, "work.md"),
        openLabel: "Open in viewer",
      },
      {
        id: "education",
        name: "education.md",
        kind: "Document",
        description: education.length
          ? education.map((item) => `${item.degree}${item.institution ? ` at ${item.institution}` : ""}`).join(" · ")
          : "No education yet.",
        icon: FileText,
        tags: education.map((item) => item.degree).filter(Boolean),
        meta: [{ label: "Entries", value: String(education.length) }],
        onOpen: () => onOpenViewer({ type: "education" }, "education.md"),
        openLabel: "Open in viewer",
      },
    ];
  }

  if (folder === "contact") {
    const items: ExplorerItem[] = [
      {
        id: "form",
        name: "message.form",
        kind: "Mail app",
        description: `Write a message to ${profile.name} in the Mail app.`,
        icon: Send,
        onOpen: onOpenMail,
        openLabel: "Open Mail app",
      },
    ];

    const contactMethods = [
      { label: "Email", type: "email", value: profile.contact.email },
      { label: "Phone", type: "phone", value: profile.contact.phone },
      { label: "Location", type: "address", value: profile.contact.location },
      ...(profile.contactMethods ?? []),
    ].filter((method) => method.label.trim() && method.value.trim());

    contactMethods.forEach((method, index) => {
      const type = method.type.trim().toLowerCase();
      const value = method.value.trim();
      if (type === "email") {
        const email = value.replace(/^mailto:/i, "");
        items.push({
          id: `method-${index}`,
          name: `${platformSlug(method.label)}.eml`,
          kind: "Email address",
          description: email,
          icon: Mail,
          href: `mailto:${email}`,
          hrefLabel: "Write email",
          meta: [{ label: "Label", value: method.label }],
        });
      } else if (type === "phone") {
        const phone = value.replace(/^tel:/i, "");
        items.push({
          id: `method-${index}`,
          name: `${platformSlug(method.label)}.tel`,
          kind: "Phone number",
          description: phone,
          icon: Phone,
          href: `tel:${phone}`,
          hrefLabel: "Call number",
          meta: [{ label: "Label", value: method.label }],
        });
      } else if ((type === "website" || type === "address" || type === "location") && isHttpUrl(value)) {
        items.push({
          id: `method-${index}`,
          name: `${platformSlug(method.label)}.url`,
          kind: "Web link",
          description: value,
          icon: Globe,
          onOpen: () => onOpenBrowser(value, method.label),
          openLabel: "Open in browser",
          meta: [{ label: "Label", value: method.label }],
        });
      } else {
        items.push({
          id: `method-${index}`,
          name: `${platformSlug(method.label)}.txt`,
          kind: "Contact detail",
          description: value,
          icon: type === "location" || type === "address" ? MapPin : FileText,
          meta: [{ label: "Label", value: method.label }],
        });
      }
    });

    profile.socialLinks
      .filter((link) => link.platform.trim() && isHttpUrl(link.url))
      .forEach((link, index) => {
        const url = link.url.trim();
        items.push({
          id: `social-${index}`,
          name: `${platformSlug(link.platform)}.url`,
          kind: "Web link",
          description: url,
          icon: Link2,
          onOpen: () => onOpenBrowser(url, link.platform),
          openLabel: "Open in browser",
        });
      });

    return items;
  }

  if (folder === "tools") {
    const tools = [
      { id: "whois", name: "whois", kind: "Network tool", description: "Look up domain registration details." },
      { id: "traceroute", name: "traceroute", kind: "Network tool", description: "Trace the route to a host." },
      { id: "ping", name: "ping", kind: "Network tool", description: "Check if a host is reachable." },
      { id: "nslookup", name: "nslookup", kind: "Network tool", description: "Look up DNS records for a host." },
    ];
    return tools.map((tool) => ({
      id: tool.id,
      name: tool.name,
      kind: tool.kind,
      description: tool.description,
      icon: Terminal,
      onOpen: () => onOpenTool(tool.id),
      openLabel: "Run tool",
    }));
  }

  return [
    {
      id: "cv",
      name: "cv.pdf",
      kind: "PDF document",
      description: resumeHref
        ? `${profile.name} — curriculum vitae.`
        : "No CV has been uploaded yet.",
      icon: FileText,
      meta: [{ label: "Status", value: resumeHref ? "Ready to view" : "Not uploaded" }],
      onOpen: onOpenPdf,
      openLabel: "Open in PDF viewer",
      actions: [
        {
          label: "Open as webpage",
          icon: Globe,
          run: () => onOpenBrowser("/cv", "CV"),
        },
        ...(resumeHref
          ? [
              {
                label: "Download",
                icon: FileText,
                run: () => window.open(resumeHref, "_blank", "noopener,noreferrer"),
              },
            ]
          : []),
      ],
    },
  ];
}

function QuickLook({
  item,
  onClose,
}: {
  item: ExplorerItem;
  onClose: () => void;
}) {
  const Icon = item.icon;
  return (
    <div
      aria-label={`Quick Look: ${item.name}`}
      aria-modal="true"
      className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm"
      role="dialog"
    >
      <button
        aria-label="Close Quick Look"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        type="button"
      />
      <div className="window-in relative z-10 w-full max-w-md rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-2xl">
        {item.preview ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted">
            <SmartImage alt={item.name} src={item.preview} />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${toneOf(Icon)}`}>
              <Icon aria-hidden="true" className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {item.kind}
              </p>
              <h2 className="break-words text-base font-bold tracking-tight">{item.name}</h2>
            </div>
          </div>
        )}
        {item.preview && (
          <div className="mt-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {item.kind}
            </p>
            <h2 className="break-words text-base font-bold tracking-tight">{item.name}</h2>
          </div>
        )}
        {item.description && (
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.description}</p>
        )}
        {item.meta && item.meta.length > 0 && (
          <dl className="mt-3 grid gap-1 rounded-xl border bg-background p-2.5 text-xs">
            {item.meta.slice(0, 4).map((entry) => (
              <div className="grid grid-cols-[72px_1fr] gap-2" key={entry.label}>
                <dt className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {entry.label}
                </dt>
                <dd className="break-all text-foreground">{entry.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {item.onOpen && item.openLabel && (
            <Button
              onClick={() => {
                onClose();
                item.onOpen?.();
              }}
              size="sm"
              type="button"
            >
              {item.openLabel}
            </Button>
          )}
          {item.href && (
            <Button asChild size="sm" type="button" variant={item.onOpen ? "outline" : "default"}>
              <a
                href={item.href}
                rel={isHttpUrl(item.href) ? "noopener noreferrer" : undefined}
                target={isHttpUrl(item.href) ? "_blank" : undefined}
              >
                {item.hrefLabel ?? "Open"}
              </a>
            </Button>
          )}
          {item.actions?.map((action) => (
            <Button
              key={action.label}
              onClick={action.run}
              size="sm"
              type="button"
              variant="outline"
            >
              <action.icon aria-hidden="true" className="h-3.5 w-3.5" />
              {action.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ExplorerAppProps {
  folder: ExplorerFolder;
  data: PortfolioData;
  resumeHref: string;
  onOpenBrowser: (url: string, title?: string) => void;
  onOpenViewer: (viewer: ViewerPayload, title: string) => void;
  onOpenPdf: () => void;
  onOpenMail: () => void;
  onOpenTool: (tool: string) => void;
}

export function ExplorerApp({
  folder,
  data,
  resumeHref,
  onOpenBrowser,
  onOpenViewer,
  onOpenPdf,
  onOpenMail,
  onOpenTool,
}: ExplorerAppProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quickLookId, setQuickLookId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const items = buildItems({
    folder,
    data,
    resumeHref,
    onOpenBrowser,
    onOpenViewer,
    onOpenPdf,
    onOpenMail,
    onOpenTool,
  });
  const quickLook = items.find((item) => item.id === quickLookId) ?? null;
  const meta = EXPLORER_META[folder];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === " " && !event.repeat) {
        if (quickLookId) {
          event.preventDefault();
          setQuickLookId(null);
        } else if (selectedId) {
          event.preventDefault();
          setQuickLookId(selectedId);
        }
      } else if (event.key === "Escape" && quickLookId) {
        event.preventDefault();
        setQuickLookId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, quickLookId]);
  const controls = (
    <div className="ml-auto flex items-center gap-1.5">
      <div className="flex items-center rounded-md border bg-background p-0.5">
        <button
          aria-label="List view"
          aria-pressed={viewMode === "list"}
          className={`grid h-6 w-6 place-items-center rounded ${
            viewMode === "list"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setViewMode("list")}
          type="button"
        >
          <List aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label="Grid view"
          aria-pressed={viewMode === "grid"}
          className={`grid h-6 w-6 place-items-center rounded ${
            viewMode === "grid"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setViewMode("grid")}
          type="button"
        >
          <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>
      <span className="shrink-0 rounded-full border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
        {items.length} {items.length === 1 ? "item" : "items"}
      </span>
    </div>
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-background sm:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="hidden items-center gap-2 border-b bg-muted px-3 py-1.5 sm:flex">
          <FolderOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-500" />
          <span className="truncate text-xs font-semibold">{meta.title}</span>
          {controls}
        </div>
        {viewMode === "list" && (
          <div className="hidden grid-cols-[1fr_130px] gap-2 border-b bg-muted px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:grid">
            <span>Name</span>
            <span>Kind</span>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <p className="p-3 text-xs text-muted-foreground">This folder is empty.</p>
          ) : viewMode === "grid" ? (
            <ul className="grid grid-cols-2 gap-2 p-1 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      aria-pressed={active}
                      className={`flex h-full w-full flex-col items-center gap-2 rounded-xl border p-3 text-center transition-colors ${
                        active
                          ? "border-sky-500/60 bg-sky-500/10 ring-1 ring-sky-500/40"
                          : "border-border bg-background hover:bg-muted"
                      }`}
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => item.onOpen?.()}
                      type="button"
                    >
                      {item.preview ? (
                        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
                          <SmartImage alt={item.name} src={item.preview} />
                        </div>
                      ) : (
                        <span
                          className={`grid h-12 w-12 place-items-center rounded-xl ${toneOf(Icon)}`}
                        >
                          <Icon aria-hidden="true" className="h-6 w-6" />
                        </span>
                      )}
                      <span className="w-full truncate text-xs font-medium">{item.name}</span>
                      <span className="w-full truncate font-mono text-[10px] text-muted-foreground">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      aria-pressed={active}
                      className={`grid w-full grid-cols-[1fr_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors sm:grid-cols-[1fr_130px] ${
                        active
                          ? "bg-sky-500/15 ring-1 ring-sky-500/40"
                          : "hover:bg-muted"
                      }`}
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => item.onOpen?.()}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${toneOf(Icon)}`}
                        >
                          <Icon aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{item.name}</span>
                          <span className="block truncate font-mono text-[10px] text-muted-foreground sm:hidden">
                            {item.kind}
                          </span>
                        </span>
                      </span>
                      <span className="hidden truncate text-[11px] text-muted-foreground sm:block">
                        {item.kind}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {/* Mobile bottom bar: folder title and view controls */}
        <div className="flex shrink-0 items-center gap-2 border-t bg-muted px-3 py-1.5 sm:hidden">
          <FolderOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-500" />
          <span className="truncate text-xs font-semibold">{meta.title}</span>
          {controls}
        </div>
      </div>

      {quickLook && (
        <QuickLook item={quickLook} onClose={() => setQuickLookId(null)} />
      )}
    </div>
  );
}
