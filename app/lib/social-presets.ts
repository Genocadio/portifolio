import {
  Github,
  Linkedin,
  Twitter,
  Instagram,
  Mail,
  Phone,
  Globe,
  Youtube,
  Facebook,
  Gitlab,
  Slack,
  Twitch,
  Dribbble,
  Figma,
  Codepen,
  Signal,
} from "lucide-react"

export const socialIcons = {
  "Github": Github,
  "Linkedin": Linkedin,
  "Twitter": Twitter,
  "Instagram": Instagram,
  "Mail": Mail,
  "Phone": Phone,
  "Globe": Globe,
  "Youtube": Youtube,
  "Facebook": Facebook,
  "Gitlab": Gitlab,
  "Slack": Slack,
  "Twitch": Twitch,
  "Dribbble": Dribbble,
  "Figma": Figma,
  "Codepen": Codepen,
  "Signal": Signal,
} as const

export type SocialPlatform = keyof typeof socialIcons