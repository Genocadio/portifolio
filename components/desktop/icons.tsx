"use client";

import { useId, type ReactNode } from "react";
import type { SimpleIcon } from "simple-icons";
import {
  siAmazonwebservices,
  siAngular,
  siBootstrap,
  siCplusplus,
  siCodepen,
  siCss3,
  siDiscord,
  siDocker,
  siDjango,
  siDribbble,
  siFacebook,
  siFastapi,
  siFigma,
  siFirebase,
  siFlask,
  siFlutter,
  siGithub,
  siGit,
  siGitlab,
  siGo,
  siGoogle,
  siGooglecloud,
  siGraphql,
  siHtml5,
  siInstagram,
  siJavascript,
  siKotlin,
  siKubernetes,
  siLinux,
  siMastodon,
  siMedium,
  siMongodb,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siNotion,
  siPhp,
  siPostgresql,
  siPython,
  siPytorch,
  siReact,
  siRedis,
  siReddit,
  siRedux,
  siRuby,
  siRust,
  siSignal,
  siSlack,
  siSpringboot,
  siStackoverflow,
  siSvelte,
  siSwift,
  siTailwindcss,
  siTelegram,
  siTensorflow,
  siTypescript,
  siTwitch,
  siVuedotjs,
  siWhatsapp,
  siX,
  siYoutube,
} from "simple-icons";
import { Globe } from "lucide-react";
import { socialIcons } from "@/app/lib/social-presets";

const socialBrandIcons: Record<string, SimpleIcon> = {
  codepen: siCodepen,
  discord: siDiscord,
  dribbble: siDribbble,
  facebook: siFacebook,
  figma: siFigma,
  github: siGithub,
  gitlab: siGitlab,
  instagram: siInstagram,
  mastodon: siMastodon,
  medium: siMedium,
  notion: siNotion,
  reddit: siReddit,
  signal: siSignal,
  slack: siSlack,
  stackoverflow: siStackoverflow,
  telegram: siTelegram,
  twitch: siTwitch,
  twitter: siX,
  whatsapp: siWhatsapp,
  x: siX,
  youtube: siYoutube,
};

const skillBrandIcons: Record<string, SimpleIcon> = {
  amazonwebservices: siAmazonwebservices,
  angular: siAngular,
  aws: siAmazonwebservices,
  bootstrap: siBootstrap,
  cplusplus: siCplusplus,
  css: siCss3,
  css3: siCss3,
  django: siDjango,
  docker: siDocker,
  fastapi: siFastapi,
  figma: siFigma,
  firebase: siFirebase,
  flask: siFlask,
  flutter: siFlutter,
  git: siGit,
  github: siGithub,
  go: siGo,
  google: siGoogle,
  googlecloud: siGooglecloud,
  googleworkspace: siGoogle,
  graphql: siGraphql,
  html: siHtml5,
  html5: siHtml5,
  javascript: siJavascript,
  kotlin: siKotlin,
  kubernetes: siKubernetes,
  linux: siLinux,
  mongodb: siMongodb,
  mysql: siMysql,
  nestjs: siNestjs,
  nextjs: siNextdotjs,
  nodejs: siNodedotjs,
  php: siPhp,
  postgresql: siPostgresql,
  python: siPython,
  pytorch: siPytorch,
  react: siReact,
  reactnative: siReact,
  redis: siRedis,
  redux: siRedux,
  ruby: siRuby,
  rust: siRust,
  springboot: siSpringboot,
  svelte: siSvelte,
  swift: siSwift,
  tailwind: siTailwindcss,
  tailwindcss: siTailwindcss,
  tensorflow: siTensorflow,
  typescript: siTypescript,
  vuejs: siVuedotjs,
};

export function normalizeIconKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\+\+/g, "plusplus")
    .replace(/[^a-z0-9]/g, "");
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// Plain icon color for app shortcuts: no tile, border, or gradient background.
export function gradientTone(gradient: string) {
  if (gradient.includes("indigo")) return "text-indigo-500 dark:text-indigo-400";
  if (gradient.includes("fuchsia")) return "text-fuchsia-500 dark:text-fuchsia-400";
  if (gradient.includes("emerald")) return "text-emerald-500 dark:text-emerald-400";
  if (gradient.includes("cyan")) return "text-cyan-500 dark:text-cyan-400";
  if (gradient.includes("amber")) return "text-amber-500 dark:text-amber-400";
  if (gradient.includes("rose") || gradient.includes("red")) return "text-rose-500 dark:text-rose-400";
  if (gradient.includes("zinc")) return "text-zinc-700 dark:text-zinc-200";
  if (gradient.includes("blue")) return "text-blue-500 dark:text-blue-400";
  if (gradient.includes("sky")) return "text-sky-500 dark:text-sky-400";
  return "text-foreground";
}

export type AppIconName =
  | "about"
  | "projects"
  | "explorer"
  | "browser"
  | "terminal"
  | "mail"
  | "pdf"
  | "taskmanager"
  | "chat"
  | "whois"
  | "traceroute"
  | "ping"
  | "nslookup"
  | "launchpad"
  | "tools";

// Solid launcher icons: macOS-style glossy tiles, Windows-style bright panels,
// and Android-style circles, mixed into one family. No line-only icons here.
export function AppIcon({ name, className }: { name: AppIconName; className?: string }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const gid = (part: string) => `appicon-${part}-${uid}`;
  const bg = gid("bg");
  const gloss = gid("gloss");
  const glossDef = (
    <linearGradient id={gloss} x1="24" y1="2" x2="24" y2="34" gradientUnits="userSpaceOnUse">
      <stop stopColor="#ffffff" stopOpacity="0.46" />
      <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.08" />
      <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
    </linearGradient>
  );

  let body: ReactNode;

  switch (name) {
    case "about":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#7dd3fc" />
              <stop offset="0.5" stopColor="#3b82f6" />
              <stop offset="1" stopColor="#1d4ed8" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <circle cx="24" cy="23.5" r="15.5" fill="#fff" fillOpacity="0.13" />
          <circle cx="24" cy="18.3" r="6.3" fill="#fff" />
          <path d="M11.8 38.6c0-6.9 5.4-11.3 12.2-11.3s12.2 4.4 12.2 11.3c0 1.2-1 2.1-2.2 2.1H14c-1.2 0-2.2-.9-2.2-2.1Z" fill="#fff" />
          <circle cx="37.5" cy="37.6" r="4.6" fill="#22c55e" stroke="#fff" strokeWidth="2" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "projects":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#a5b4fc" />
              <stop offset="0.5" stopColor="#6366f1" />
              <stop offset="1" stopColor="#4338ca" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M9.5 15.2a3.2 3.2 0 0 1 3.2-3.2h6.8c.85 0 1.66.34 2.26.94l1.9 1.9h11.6a3.2 3.2 0 0 1 3.2 3.2v10.5H9.5V15.2Z" fill="#fff" fillOpacity="0.82" />
          <path d="M8.5 22.2c0-1.77 1.43-3.2 3.2-3.2h24.6c1.77 0 3.2 1.43 3.2 3.2l-1.9 12.4a3.2 3.2 0 0 1-3.16 2.72H13.56a3.2 3.2 0 0 1-3.16-2.72L8.5 22.2Z" fill="#fff" />
          <rect x="17.4" y="24.8" width="5.2" height="5.2" rx="1.5" fill="#fbbf24" />
          <rect x="25" y="24.8" width="5.2" height="5.2" rx="1.5" fill="#fb7185" />
          <rect x="17.4" y="31.4" width="5.2" height="4.8" rx="1.4" fill="#38bdf8" />
          <rect x="25" y="31.4" width="5.2" height="4.8" rx="1.4" fill="#34d399" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "explorer":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="10" y1="4" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fde047" />
              <stop offset="0.52" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#d97706" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M9.5 15.5a3.2 3.2 0 0 1 3.2-3.2h7.1c.85 0 1.66.34 2.26.94l2.3 2.3h11.4a3.2 3.2 0 0 1 3.2 3.2v8H9.5v-11.2Z" fill="#fff" fillOpacity="0.9" />
          <rect x="22" y="11.8" width="13" height="11" rx="2.5" fill="#2563eb" />
          <path d="M9 19.8c0-1.77 1.43-3.2 3.2-3.2h23.6c1.77 0 3.2 1.43 3.2 3.2l-2.1 14.6A3.2 3.2 0 0 1 33.74 37H14.26a3.2 3.2 0 0 1-3.16-2.6L9 19.8Z" fill="#fff" />
          <rect x="14.2" y="29.6" width="19.6" height="3.6" rx="1.8" fill="#2563eb" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "browser":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38bdf8" />
              <stop offset="0.55" stopColor="#2563eb" />
              <stop offset="1" stopColor="#1e40af" />
            </linearGradient>
            {glossDef}
          </defs>
          <circle cx="24" cy="25" r="21" fill="#0f172a" opacity="0.18" />
          <circle cx="24" cy="24" r="21" fill={`url(#${bg})`} />
          <circle cx="24" cy="24" r="20.3" stroke="#fff" strokeOpacity="0.48" strokeWidth="1.2" />
          <circle cx="24" cy="24.9" r="14.2" fill="#1e3a8a" opacity="0.2" />
          <circle cx="24" cy="24" r="14.2" fill="#fff" />
          <g transform="rotate(45 24 24)">
            <path d="M24 10.4 29.6 24H18.4L24 10.4Z" fill="#ef4444" />
            <path d="M24 37.6 18.4 24h11.2L24 37.6Z" fill="#1e3a8a" fillOpacity="0.78" />
          </g>
          <circle cx="24" cy="24" r="2.6" fill="#fff" stroke="#2563eb" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="21" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "terminal":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="10" y1="4" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#475569" />
              <stop offset="0.55" stopColor="#1e293b" />
              <stop offset="1" stopColor="#0f172a" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="3" y="3.8" width="42" height="42" rx="9" fill="#0f172a" opacity="0.2" />
          <rect x="3" y="3" width="42" height="42" rx="9" fill={`url(#${bg})`} />
          <rect x="3.7" y="3.7" width="40.6" height="40.6" rx="8.3" stroke="#fff" strokeOpacity="0.32" strokeWidth="1.2" />
          <rect x="6.8" y="8.8" width="34.4" height="30.4" rx="5.5" fill="#0b1220" fillOpacity="0.55" />
          <path d="M13.2 16.8 21.2 23l-8 6.2" fill="none" stroke="#f8fafc" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="27.2" width="11" height="4.4" rx="2.2" fill="#38bdf8" />
          <rect x="3" y="3" width="42" height="42" rx="9" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "mail":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60a5fa" />
              <stop offset="0.55" stopColor="#2563eb" />
              <stop offset="1" stopColor="#1e3a8a" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <rect x="9" y="14.5" width="30" height="20.5" rx="4.5" fill="#fff" />
          <path d="M11.8 17.2 24 26.3l12.2-9.1" fill="none" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36.5" cy="13.5" r="4.6" fill="#ef4444" stroke="#fff" strokeWidth="2" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "pdf":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="10" y1="4" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fb7185" />
              <stop offset="0.5" stopColor="#ef4444" />
              <stop offset="1" stopColor="#b91c1c" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="3" y="3.8" width="42" height="42" rx="11" fill="#0f172a" opacity="0.18" />
          <rect x="3" y="3" width="42" height="42" rx="11" fill={`url(#${bg})`} />
          <rect x="3.7" y="3.7" width="40.6" height="40.6" rx="10.3" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M14 8.5h12.2a3 3 0 0 1 2.12.88l6.3 6.3a3 3 0 0 1 .88 2.12V37a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V11.5a3 3 0 0 1 3-3Z" fill="#fff" />
          <path d="M26.8 8.5v4.3a2.5 2.5 0 0 0 2.5 2.5h4.3l-6.8-6.8Z" fill="#fecaca" />
          <rect x="14.5" y="19.8" width="10.5" height="2.6" rx="1.3" fill="#fca5a5" />
          <rect x="13" y="24.8" width="22" height="9.6" rx="2.6" fill="#dc2626" />
          <text x="24" y="31.9" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="7.2" fontWeight="800" fill="#fff" letterSpacing="0.2">PDF</text>
          <rect x="3" y="3" width="42" height="42" rx="11" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "taskmanager":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="10" y1="4" x2="38" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3b82f6" />
              <stop offset="0.55" stopColor="#1d4ed8" />
              <stop offset="1" stopColor="#1e3a8a" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="3" y="3.8" width="42" height="42" rx="10" fill="#0f172a" opacity="0.18" />
          <rect x="3" y="3" width="42" height="42" rx="10" fill={`url(#${bg})`} />
          <rect x="3.7" y="3.7" width="40.6" height="40.6" rx="9.3" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.2" />
          <rect x="7.5" y="10.5" width="33" height="27" rx="5.5" fill="#fff" />
          <rect x="11" y="14" width="26" height="19.5" rx="3.2" fill="#0b1b3a" />
          <rect x="13.6" y="25" width="3.8" height="6" rx="1.5" fill="#34d399" />
          <rect x="19.2" y="21" width="3.8" height="10" rx="1.5" fill="#22d3ee" />
          <rect x="24.8" y="23.2" width="3.8" height="7.8" rx="1.5" fill="#60a5fa" />
          <rect x="30.4" y="18.5" width="3.8" height="12.5" rx="1.5" fill="#a3e635" />
          <rect x="3" y="3" width="42" height="42" rx="10" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "chat":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f0abfc" />
              <stop offset="0.52" stopColor="#a855f7" />
              <stop offset="1" stopColor="#6d28d9" />
            </linearGradient>
            {glossDef}
          </defs>
          <circle cx="24" cy="25" r="21" fill="#0f172a" opacity="0.18" />
          <circle cx="24" cy="24" r="21" fill={`url(#${bg})`} />
          <circle cx="24" cy="24" r="20.3" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.2" />
          <rect x="9.5" y="11.5" width="29" height="21" rx="8.5" fill="#fff" />
          <path d="M17 29 13.5 38 26 32.5H17Z" fill="#fff" />
          <path d="M24 13.8l2.25 5.45L31.7 21.5l-5.45 2.25L24 29.2l-2.25-5.45L16.3 21.5l5.45-2.25L24 13.8Z" fill="#8b5cf6" />
          <circle cx="24" cy="24" r="21" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "whois":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38bdf8" />
              <stop offset="0.55" stopColor="#2563eb" />
              <stop offset="1" stopColor="#1e40af" />
            </linearGradient>
            {glossDef}
          </defs>
          <circle cx="24" cy="25" r="21" fill="#0f172a" opacity="0.18" />
          <circle cx="24" cy="24" r="21" fill={`url(#${bg})`} />
          <circle cx="24" cy="24" r="20.3" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="24" cy="25.2" r="12" fill="#1e3a8a" opacity="0.22" />
          <circle cx="24" cy="24.2" r="12" fill="#fff" />
          <ellipse cx="24" cy="24.2" rx="5.2" ry="11.2" stroke="#2563eb" strokeWidth="2.2" />
          <path d="M12.4 24.2h23.2M14.5 19.2h19M14.5 29.2h19" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="24" r="21" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "traceroute":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#c084fc" />
              <stop offset="0.52" stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#6d28d9" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="12" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="11.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M14.5 17.5 24 29.5l10.5-13" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14.5" cy="17.5" r="4.6" fill="#fff" />
          <circle cx="24" cy="29.5" r="4.6" fill="#fff" />
          <circle cx="34.5" cy="16.5" r="4.6" fill="#fff" />
          <circle cx="24" cy="29.5" r="1.9" fill="#8b5cf6" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "ping":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4ade80" />
              <stop offset="0.52" stopColor="#10b981" />
              <stop offset="1" stopColor="#047857" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="12" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="11.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M17.8 26.2a8.8 8.8 0 0 1 12.4 0M13.8 21.8a14.4 14.4 0 0 1 20.4 0" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="24" cy="32.5" r="3.4" fill="#fff" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "tools":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fde68a" />
              <stop offset="0.52" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#b45309" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <path d="M9.5 15.5a3.2 3.2 0 0 1 3.2-3.2h7.1c.85 0 1.66.34 2.26.94l2.3 2.3h11.4a3.2 3.2 0 0 1 3.2 3.2v14.1a3.2 3.2 0 0 1-3.2 3.2H12.7a3.2 3.2 0 0 1-3.2-3.2V15.5Z" fill="#fff" fillOpacity="0.94" />
          <path d="M17.6 30.5h12.8M17.6 26.2h12.8" stroke="#d97706" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="17.8" cy="30.5" r="1.8" fill="#b45309" />
          <circle cx="30.2" cy="30.5" r="1.8" fill="#b45309" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "launchpad":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#cbd5e1" />
              <stop offset="0.5" stopColor="#64748b" />
              <stop offset="1" stopColor="#334155" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="13" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="12.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <rect x="11" y="11" width="11.5" height="11.5" rx="3.2" fill="#38bdf8" />
          <rect x="25.5" y="11" width="11.5" height="11.5" rx="3.2" fill="#fbbf24" />
          <rect x="11" y="25.5" width="11.5" height="11.5" rx="3.2" fill="#34d399" />
          <rect x="25.5" y="25.5" width="11.5" height="11.5" rx="3.2" fill="#f472b6" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="13" fill={`url(#${gloss})`} />
        </>
      );
      break;

    case "nslookup":
      body = (
        <>
          <defs>
            <linearGradient id={bg} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fbbf24" />
              <stop offset="0.52" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={gid("lens")} x1="17" y1="13" x2="28" y2="31" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fef3c7" />
              <stop offset="1" stopColor="#fbbf24" />
            </linearGradient>
            {glossDef}
          </defs>
          <rect x="2.5" y="3" width="43" height="43" rx="12" fill="#0f172a" opacity="0.18" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${bg})`} />
          <rect x="3.25" y="3.25" width="41.5" height="41.5" rx="11.25" stroke="#fff" strokeOpacity="0.42" strokeWidth="1.2" />
          <circle cx="22.2" cy="22.4" r="10.2" fill="#7c2d12" opacity="0.2" />
          <circle cx="21.5" cy="21.7" r="10.2" fill="#fff" />
          <circle cx="21.5" cy="21.7" r="5.8" fill={`url(#${gid("lens")})`} />
          <circle cx="19.4" cy="19.6" r="1.6" fill="#fff" fillOpacity="0.75" />
          <rect x="29" y="28.7" width="11.5" height="5" rx="2.5" transform="rotate(45 29 28.7)" fill="#fff" />
          <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill={`url(#${gloss})`} />
        </>
      );
      break;
  }

  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_5px_8px_rgba(0,0,0,0.32)] ${className ?? ""}`}
      fill="none"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      {body}
    </svg>
  );
}

export function BrandIcon({ icon, className }: { icon: SimpleIcon; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d={icon.path} />
    </svg>
  );
}

export function SkillIcon({ name, className }: { name: string; className?: string }) {
  const brandIcon = skillBrandIcons[normalizeIconKey(name)];
  if (brandIcon) return <BrandIcon icon={brandIcon} className={className} />;
  return <Globe aria-hidden="true" className={className} />;
}

export function SocialIcon({ platform, className }: { platform: string; className?: string }) {
  const normalizedPlatform = normalizeIconKey(platform);
  const brandIcon = socialBrandIcons[normalizedPlatform];
  if (brandIcon) return <BrandIcon icon={brandIcon} className={className} />;

  const Icon =
    Object.entries(socialIcons).find(
      ([name]) => normalizeIconKey(name) === normalizedPlatform,
    )?.[1] ?? Globe;
  return <Icon aria-hidden="true" className={className} />;
}
