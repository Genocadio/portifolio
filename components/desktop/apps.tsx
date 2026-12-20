"use client";

import type React from "react";
import { useState } from "react";
import Image from "next/image";
import {
  Briefcase,
  GraduationCap,
  Image as LucideImage,
  Mail,
  MapPin,
  Phone,
  Send,
  Link2,
} from "lucide-react";
import type { ContactMethod, PortfolioData } from "@/app/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { isHttpUrl, SkillIcon, SocialIcon } from "@/components/desktop/icons";

type Project = PortfolioData["projects"]["featured"][number];

export function isConfiguredLink(value: string) {
  return isHttpUrl(value);
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
      {children}
    </p>
  );
}

export function SmartImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
        <LucideImage aria-hidden="true" className="h-8 w-8" />
        <span className="px-4 text-center font-mono text-[10px] uppercase tracking-widest">
          {alt || "No preview"}
        </span>
      </div>
    );
  }
  return (
    <Image
      alt={alt}
      className={className ?? "object-cover"}
      fill
      onError={() => setFailed(true)}
      sizes="(max-width: 768px) 90vw, 640px"
      src={src}
    />
  );
}

export function AboutApp({ data }: { data: PortfolioData }) {
  const { profile } = data;
  const links = profile.socialLinks.filter(
    (link) => link.platform.trim() && isHttpUrl(link.url),
  );
  return (
    <div className="space-y-6 p-5 sm:p-7">
      <div>
        <SectionLabel>README.md</SectionLabel>
        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          {profile.name}
        </h2>
        {profile.title && (
          <p className="mt-1 text-sm text-muted-foreground">{profile.title}</p>
        )}
      </div>
      {profile.description && (
        <p className="text-sm leading-7 text-muted-foreground">{profile.description}</p>
      )}
      {profile.about && (
        <div className="rounded-lg border bg-muted p-4 font-mono text-xs leading-6 text-muted-foreground">
          <span className="text-primary">$</span> {profile.about}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: Briefcase,
            text: profile.facts.experience,
            tone: "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300",
          },
          {
            icon: GraduationCap,
            text: profile.facts.education,
            tone: "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300",
          },
          {
            icon: MapPin,
            text: profile.facts.availability,
            tone: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
          },
        ]
          .filter((fact) => fact.text.trim())
          .map((fact) => (
            <div
              className="flex items-center gap-2.5 rounded-lg border bg-background px-3 py-2.5 text-xs"
              key={fact.text}
            >
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${fact.tone}`}>
                <fact.icon aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              <span>{fact.text}</span>
            </div>
          ))}
      </div>
      {links.length > 0 && (
        <div className="space-y-2">
          <SectionLabel>Links</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {links.map((link, index) => (
              <a
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs transition-colors hover:border-primary/50 hover:bg-background hover:text-primary"
                href={link.url}
                key={`${link.platform}-${index}`}
                rel="noopener noreferrer"
                target="_blank"
              >
                <SocialIcon className="h-3.5 w-3.5" platform={link.platform} />
                {link.platform}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SkillsApp({ data }: { data: PortfolioData }) {
  const categories = data.skills.categories.filter(
    (category) => category.title.trim() && category.skills.length > 0,
  );
  return (
    <div className="space-y-6 p-5 sm:p-7">
      <div>
        <SectionLabel>toolkit/</SectionLabel>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">Skills & expertise</h2>
      </div>
      {categories.length === 0 ? (
        <p className="text-sm text-muted-foreground">Skills are being updated.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((category) => (
            <div className="rounded-xl border border-border bg-background p-4" key={category.title}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{category.title}</h3>
                <Badge className="rounded-full" variant="secondary">
                  {category.skills.length}
                </Badge>
              </div>
              <ul className="space-y-1.5">
                {category.skills.map((skill, index) => (
                  <li
                    className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted"
                    key={`${skill.name}-${index}`}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-primary">
                      <SkillIcon className="h-3.5 w-3.5" name={skill.name} />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{skill.name}</span>
                    {skill.level && (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 font-mono text-[10px] leading-none text-primary">
                        {skill.level}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExperienceApp({
  data,
  part = "all",
}: {
  data: PortfolioData;
  part?: "all" | "work" | "education";
}) {
  const work = part === "education" ? [] : data.experience.work;
  const education = part === "work" ? [] : data.experience.education;
  const label = part === "work" ? "work.md" : part === "education" ? "education.md" : "experience.md";
  const heading =
    part === "work"
      ? "Work experience"
      : part === "education"
        ? "Education"
        : "Experience & education";
  return (
    <div className="space-y-8 p-5 sm:p-7">
      <div>
        <SectionLabel>{label}</SectionLabel>
        <h2 className="mt-2 text-2xl font-bold tracking-tight">{heading}</h2>
      </div>
      {work.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Briefcase aria-hidden="true" className="h-4 w-4 text-primary" /> Work experience
          </h3>
          <div className="space-y-3 border-l pl-4">
            {work.map((item, index) => (
              <article className="relative rounded-lg border border-border bg-background p-4" key={index}>
                <span className="absolute -left-[21px] top-5 h-2 w-2 rounded-full bg-primary" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold">{item.role}</h4>
                  {item.period && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {item.period}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.company}</p>
                {item.description && (
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {education.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <GraduationCap aria-hidden="true" className="h-4 w-4 text-primary" /> Education
          </h3>
          <div className="space-y-3 border-l pl-4">
            {education.map((item, index) => (
              <article className="relative rounded-lg border border-border bg-background p-4" key={index}>
                <span className="absolute -left-[21px] top-5 h-2 w-2 rounded-full bg-primary" />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold">{item.degree}</h4>
                  {item.period && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {item.period}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.institution}</p>
                {item.description && (
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {work.length === 0 && education.length === 0 && (
        <p className="text-sm text-muted-foreground">Nothing has been added yet.</p>
      )}
    </div>
  );
}

function getContactHref(method: ContactMethod) {
  const type = method.type.trim().toLowerCase();
  const value = method.value.trim();
  if (type === "email") return `mailto:${value.replace(/^mailto:/i, "")}`;
  if (type === "phone") return `tel:${value.replace(/^tel:/i, "")}`;
  if ((type === "website" || type === "address" || type === "location") && isHttpUrl(value))
    return value;
  return undefined;
}

function getContactDisplayValue(method: ContactMethod) {
  const type = method.type.trim().toLowerCase();
  if (type === "email") return method.value.replace(/^mailto:/i, "");
  if (type === "phone") return method.value.replace(/^tel:/i, "");
  return method.value;
}

export function ContactApp({ data }: { data: PortfolioData }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const methods: ContactMethod[] = [
    { label: "Email", type: "email", value: data.profile.contact.email },
    { label: "Phone", type: "phone", value: data.profile.contact.phone },
    { label: "Location", type: "address", value: data.profile.contact.location },
    ...(data.profile.contactMethods ?? []),
  ].filter((method) => method.label.trim() && method.value.trim());

  const socialLinks = data.profile.socialLinks.filter(
    (link) => link.platform.trim() && isHttpUrl(link.url),
  );

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setStatus(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error ?? "Could not send your message.");
      }
      setStatus({ type: "success", text: "Message sent. I will reply soon." });
      setForm({ name: "", email: "", subject: "", message: "", website: "" });
    } catch (error) {
      setStatus({
        type: "error",
        text: error instanceof Error ? error.message : "Could not send your message.",
      });
    } finally {
      setSending(false);
    }
  };

  const icons = { email: Mail, phone: Phone, address: MapPin, location: MapPin };

  return (
    <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[220px_1fr]">
      <div className="space-y-4">
        <div>
          <SectionLabel>contact.sh</SectionLabel>
          <h2 className="mt-1 text-xl font-bold tracking-tight">Get in touch</h2>
        </div>
        <div className="space-y-3">
          {methods.map((method, index) => {
            const type = method.type.trim().toLowerCase();
            const Icon = icons[type as keyof typeof icons] ?? Link2;
            const href = getContactHref(method);
            const value = getContactDisplayValue(method);
            return (
              <div className="flex items-start gap-3" key={`${method.label}-${index}`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {method.label}
                  </p>
                  {href ? (
                    <a
                      className="break-all text-sm transition-colors hover:text-primary"
                      href={href}
                      rel={type === "website" ? "noopener noreferrer" : undefined}
                      target={type === "website" ? "_blank" : undefined}
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="break-words text-sm">{value}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {socialLinks.length > 0 && (
          <div className="flex gap-2">
            {socialLinks.map((link, index) => (
              <a
                aria-label={link.platform}
                className="grid h-9 w-9 place-items-center rounded-lg border bg-background transition-colors hover:border-primary/50 hover:text-primary"
                href={link.url}
                key={`${link.platform}-${index}`}
                rel="noopener noreferrer"
                target="_blank"
              >
                <SocialIcon className="h-4 w-4" platform={link.platform} />
              </a>
            ))}
          </div>
        )}
      </div>

      <form className="space-y-3" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="name">
              Name
            </label>
            <Input
              id="name"
              maxLength={120}
              onChange={(event) => setForm((c) => ({ ...c, name: event.target.value }))}
              placeholder="Your name"
              required
              value={form.name}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="email">
              Email
            </label>
            <Input
              id="email"
              onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))}
              placeholder="you@example.com"
              required
              type="email"
              value={form.email}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium" htmlFor="subject">
            Subject
          </label>
          <Input
            id="subject"
            maxLength={200}
            onChange={(event) => setForm((c) => ({ ...c, subject: event.target.value }))}
            placeholder="Project inquiry or job offer"
            value={form.subject}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium" htmlFor="message">
            Message
          </label>
          <Textarea
            className="min-h-[110px]"
            id="message"
            maxLength={4000}
            onChange={(event) => setForm((c) => ({ ...c, message: event.target.value }))}
            placeholder="Tell me about your project or opportunity..."
            required
            value={form.message}
          />
        </div>
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="website">Website</label>
          <Input
            autoComplete="off"
            id="website"
            onChange={(event) => setForm((c) => ({ ...c, website: event.target.value }))}
            tabIndex={-1}
            value={form.website}
          />
        </div>
        {status && (
          <p
            className={
              status.type === "error" ? "text-sm text-destructive" : "text-sm text-primary"
            }
            role={status.type === "error" ? "alert" : "status"}
          >
            {status.text}
          </p>
        )}
        <Button className="w-full sm:w-auto" disabled={sending} type="submit">
          {sending ? "Sending…" : "Send message"}
          <Send className="ml-2 h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
