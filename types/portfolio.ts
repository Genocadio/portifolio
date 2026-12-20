export interface SocialLink {
  platform: string
  url: string
}

export interface Profile {
  name: string
  title: string
  location: string
  about: string
  avatar: {
    src: string
    alt: string
  }
  socialLinks: SocialLink[]
  contactMethods?: ContactMethod[]
}

export interface ContactMethod {
  label: string
  type: string
  value: string
}

export interface Skill {
  name: string
  level: string
}

export interface SkillCategory {
  title: string
  skills: Skill[]
}

export interface Skills {
  categories: SkillCategory[]
}

export interface Service {
  title: string
  description: string
}

export interface ExperienceItem {
  role?: string
  company?: string
  degree?: string
  institution?: string
  period: string
  description: string
}

export interface Experience {
  work: ExperienceItem[]
  education: ExperienceItem[]
}

export interface ProjectImage {
  src: string
  alt: string
}

export interface ProjectTechnologies {
  frontend: string[]
  backend: string[]
  services: string[]
}

export interface ProjectLink {
  view: string
  source: string
}

export interface FeaturedProject {
  title: string
  description: string
  longDescription: string
  image: ProjectImage
  skills: string[]
  links: ProjectLink
  features: string[]
  technologies: ProjectTechnologies
}

export interface AdditionalProject {
  title: string
  description: string
  longDescription: string
  image: ProjectImage
  skills: string[]
  links: ProjectLink
  features: string[]
  technologies: ProjectTechnologies
}

export interface Projects {
  featured: FeaturedProject[]
  additional: AdditionalProject[]
}

export interface Contact {
  email: string
  phone: string
  location: string
  socialLinks: SocialLink[]
}

export interface PortfolioData {
  profile: Profile
  skills: Skills
  services: Service[]
  experience: Experience
  projects: Projects
  contact: Contact
} 