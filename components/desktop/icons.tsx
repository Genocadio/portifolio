"use client";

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
