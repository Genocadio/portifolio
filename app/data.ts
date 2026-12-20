import defaultPortfolioData from "@/data/portfolio.json";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type ChatProvider = "openai" | "anthropic" | "gemini"

export const chatProviders: ChatProvider[] = ["openai", "anthropic", "gemini"]

export function isChatProvider(value: unknown): value is ChatProvider {
  return typeof value === "string" && (chatProviders as string[]).includes(value)
}

export type PortfolioData = {
  chat?: {
    enabled: boolean
    provider: ChatProvider
  }
  profile: {
    name: string
    title: string
    location: string
    about: string
    description: string
    avatar: {
      src: string
      alt: string
    }
    resumeUrl?: string
    socialLinks: {
      platform: string
      url: string
    }[]
    contactMethods?: ContactMethod[]
    facts: {
      experience: string
      education: string
      availability: string
    }
    contact: ContactInfo
  }
  skills: {
    categories: {
      title: string
      skills: {
        name: string
        level: string
      }[]
    }[]
  }
  services: {
    title: string
    description: string
  }[]
  experience: {
    work: {
      role: string
      company: string
      period: string
      description: string
    }[]
    education: {
      degree: string
      institution: string
      period: string
      description: string
    }[]
  }
  projects: {
    featured: {
      title: string
      description: string
      longDescription: string
      images: {
        src: string
        alt: string
      }[]
      skills: string[]
      links: {
        view: string
        source: string
      }
      features: string[]
      technologies: {
        frontend: string[]
        backend: string[]
        services: string[]
      }
    }[]
    additional: {
      title: string
      description: string
      longDescription: string
      images: {
        src: string
        alt: string
      }[]
      skills: string[]
      links: {
        view: string
        source: string
      }
      features: string[]
      technologies: {
        frontend: string[]
        backend: string[]
        services: string[]
      }
    }[]
  }
}

export type ContactInfo = {
  email: string
  phone: string
  location: string
}

export type ContactMethod = {
  label: string
  type: string
  value: string
}

const rawDefault = defaultPortfolioData as Record<string, unknown>;

export function coercePortfolioData(value: unknown): PortfolioData | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  // Already in normalized shape
  if (isPortfolioData(v)) return v as PortfolioData;
  // Raw data/portfolio.json shape: top-level contact + project.image (singular)
  const profile = v.profile as Record<string, unknown> | undefined;
  const projects = v.projects as Record<string, unknown> | undefined;
  const chat = v.chat as Record<string, unknown> | undefined;
  const contact = (v.contact ?? profile?.contact) as Record<string, unknown> | undefined;
  if (!profile || !projects || !contact) return null;
  const mapProject = (project: unknown) => {
    if (typeof project !== "object" || project === null) return project;
    const p = project as Record<string, unknown>;
    if (Array.isArray(p.images)) return p;
    if (p.image && typeof p.image === "object") {
      const { image, ...rest } = p as Record<string, unknown> & { image: unknown };
      return { ...rest, images: [image] };
    }
    return p;
  };
  const candidate = {
    ...v,
    chat: {
      enabled: Boolean(chat?.enabled),
      provider: isChatProvider(chat?.provider) ? chat.provider : "openai",
    },
    profile: { ...profile, contact },
    projects: {
      featured: Array.isArray(projects.featured) ? projects.featured.map(mapProject) : [],
      additional: Array.isArray(projects.additional) ? projects.additional.map(mapProject) : [],
    },
  };
  return isPortfolioData(candidate) ? (candidate as PortfolioData) : null;
}

export const initialPortfolioData: PortfolioData = coercePortfolioData(rawDefault)!;

export function isPortfolioData(value: unknown): value is PortfolioData {
  if (typeof value !== "object" || value === null) return false;
  const portfolio = value as Record<string, unknown>;
  const profile = portfolio.profile as Record<string, unknown> | undefined;
  const projects = portfolio.projects as Record<string, unknown> | undefined;
  const skills = portfolio.skills as Record<string, unknown> | undefined;
  const experience = portfolio.experience as Record<string, unknown> | undefined;
  const isRecord = (item: unknown): item is Record<string, unknown> =>
    typeof item === "object" && item !== null && !Array.isArray(item);
  const isStringArray = (item: unknown) =>
    Array.isArray(item) && item.every((entry) => typeof entry === "string");
  const isExperienceArray = (item: unknown, titleKey: "role" | "degree", companyKey: "company" | "institution") =>
    Array.isArray(item) &&
    item.every(
      (entry) =>
        isRecord(entry) &&
        typeof entry[titleKey] === "string" &&
        typeof entry[companyKey] === "string" &&
        typeof entry.period === "string" &&
        typeof entry.description === "string",
    );
  const isSkillCategories = (item: unknown) =>
    Array.isArray(item) &&
    item.every(
      (category) =>
        isRecord(category) &&
        typeof category.title === "string" &&
        Array.isArray(category.skills) &&
        category.skills.every(
          (skill: unknown) =>
            isRecord(skill) &&
            typeof skill.name === "string" &&
            typeof skill.level === "string" &&
            (skill.icon === undefined || typeof skill.icon === "string"),
        ),
    );
  const isProjectArray = (item: unknown) =>
    Array.isArray(item) &&
    item.every(
      (project) =>
        isRecord(project) &&
        typeof project.title === "string" &&
        Array.isArray(project.images) &&
        project.images.every(
          (image: unknown) =>
            isRecord(image) &&
            typeof image.src === "string" &&
            typeof image.alt === "string",
        ) &&
        isRecord(project.links) &&
        typeof project.links.view === "string" &&
        typeof project.links.source === "string" &&
        isRecord(project.technologies) &&
        isStringArray(project.skills) &&
        isStringArray(project.features) &&
        isStringArray(project.technologies.frontend) &&
        isStringArray(project.technologies.backend) &&
        isStringArray(project.technologies.services),
    );

  return Boolean(
    (portfolio.chat === undefined ||
      (isRecord(portfolio.chat) &&
        typeof portfolio.chat.enabled === "boolean" &&
        isChatProvider(portfolio.chat.provider))) &&
    profile &&
      typeof profile.name === "string" &&
      typeof profile.title === "string" &&
      typeof profile.location === "string" &&
      typeof profile.about === "string" &&
      typeof profile.description === "string" &&
      isRecord(profile.avatar) &&
      typeof profile.avatar.src === "string" &&
      typeof profile.avatar.alt === "string" &&
      (profile.resumeUrl === undefined || typeof profile.resumeUrl === "string") &&
      Array.isArray(profile.socialLinks) &&
      profile.socialLinks.every(
        (link: unknown) =>
          isRecord(link) &&
          typeof link.platform === "string" &&
          typeof link.url === "string",
      ) &&
      (profile.contactMethods === undefined ||
        (Array.isArray(profile.contactMethods) &&
          profile.contactMethods.every(
            (method: unknown) =>
              isRecord(method) &&
              typeof method.label === "string" &&
              typeof method.type === "string" &&
              typeof method.value === "string",
          ))) &&
      isRecord(profile.facts) &&
      typeof profile.facts.experience === "string" &&
      typeof profile.facts.education === "string" &&
      typeof profile.facts.availability === "string" &&
      isRecord(profile.contact) &&
      typeof profile.contact.email === "string" &&
      typeof profile.contact.phone === "string" &&
      typeof profile.contact.location === "string" &&
      skills &&
      isSkillCategories(skills.categories) &&
      Array.isArray(portfolio.services) &&
      portfolio.services.every(
        (service: unknown) =>
          isRecord(service) &&
          typeof service.title === "string" &&
          typeof service.description === "string" &&
          (service.icon === undefined || typeof service.icon === "string"),
      ) &&
      experience &&
      isExperienceArray(experience.work, "role", "company") &&
      isExperienceArray(experience.education, "degree", "institution") &&
      projects &&
      isProjectArray(projects.featured) &&
      isProjectArray(projects.additional),
  );
}

export function normalizePortfolioData(data: PortfolioData): PortfolioData {
  const { profile, skills, services, experience, chat, ...rest } = data

  return {
    ...rest,
    chat: {
      enabled: chat?.enabled ?? false,
      provider: isChatProvider(chat?.provider) ? chat.provider : "openai",
    },
    profile: {
      ...profile,
      resumeUrl: profile.resumeUrl ?? "",
      socialLinks: profile.socialLinks.map(({ platform, url }) => ({ platform, url })),
      contactMethods: (profile.contactMethods ?? []).map(({ label, type, value }) => ({
        label,
        type,
        value,
      })),
    },
    skills: {
      ...skills,
      categories: skills.categories.map((category) => ({
        title: category.title,
        skills: category.skills.map(({ name, level }) => ({ name, level })),
      })),
    },
    services: services.map(({ title, description }) => ({ title, description })),
    experience: {
      ...experience,
      work: experience.work.map(({ role, company, period, description }) => ({
        role,
        company,
        period,
        description,
      })),
      education: experience.education.map(
        ({ degree, institution, period, description }) => ({
          degree,
          institution,
          period,
          description,
        }),
      ),
    },
  }
}

export async function getPortfolioData(): Promise<PortfolioData> {
  if (!isSupabaseConfigured()) return initialPortfolioData;

  let data: { content: unknown } | null = null;
  let error: { code?: string; message: string } | null = null;
  try {
    const result = await Promise.race([
      getSupabaseClient()
        .from("portfolio_content")
        .select("content")
        .eq("id", "main")
        .eq("published", true)
        .maybeSingle(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Supabase request timed out.")), 3000),
      ),
    ]);
    data = result.data as { content: unknown } | null;
    error = result.error as { code?: string; message: string } | null;
  } catch (caught) {
    console.warn(
      "Supabase unreachable; serving sample portfolio data.",
      caught instanceof Error ? caught.message : caught,
    );
    return initialPortfolioData;
  }

  if (error) {
    if (error.code === "PGRST205") {
      console.warn("Supabase portfolio table is missing; serving sample portfolio data. Run supabase/schema.sql to set it up.");
      return initialPortfolioData;
    }
    console.warn(`Supabase portfolio load failed: ${error.message}; serving sample portfolio data.`);
    return initialPortfolioData;
  }
  if (!data) return initialPortfolioData;
  const coerced = coercePortfolioData(data.content);
  if (!coerced) {
    console.warn(
      "The published Supabase portfolio record has an invalid content shape; serving sample portfolio data.",
    );
    return initialPortfolioData;
  }

  return normalizePortfolioData(coerced);
}