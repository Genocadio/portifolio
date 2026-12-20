// Profile Types
export interface Profile {
  name: string
  title: string
  location: string
  description: string
  about: string
  avatar: {
    src: string
    alt: string
  }
  facts: ProfileFacts
  socialLinks: SocialLink[]
  contact: ContactInfo
}

export interface ProfileFacts {
  experience: string
  education: string
  availability: string
}

export interface SocialLink {
  platform: string
  url: string
}

// Skills Types
export interface SkillsData {
  categories: SkillCategory[]
}

export interface SkillCategory {
  title: string
  skills: Skill[]
}

export interface Skill {
  projects: never[]
  id: any
  name: string
  level: string
}

// Services Types
export interface Service {
  title: string
  description: string
}

// Experience Types
export interface ExperienceData {
  work: WorkExperience[]
  education: EducationExperience[]
}

export interface WorkExperience {
  role: string
  company: string
  period: string
  description: string
  acquiredSkills: string[]
}

export interface EducationExperience {
  degree: string
  institution: string
  period: string
  description: string
  acquiredSkills: string[]
}

// Projects Types
export interface ProjectsData {
  featured: Project[]
  additional: Project[]
}

export interface Project {
  id: string
  title: string
  description: string
  longDescription: string
  images: {
    src: string
    alt: string
  }[]
  skills: string[]
  links: ProjectLinks
  features: string[]
  technologies: ProjectTechnologies
  type: "featured" | "additional"
}

export interface ProjectLinks {
  view: string
  source: string
}

export interface ProjectTechnologies {
  frontend: string[]
  backend: string[]
  services: string[]
}

// Contact Types
export interface ContactInfo {
  email: string
  phone: string
  location: string
}

// Portfolio Data
export interface PortfolioData {
  profile: Profile
  skills: SkillsData
  services: Service[]
  experience: ExperienceData
  projects: ProjectsData
  contact: ContactInfo
}

// Data Actions Types
export interface ProjectInput {
  name: string
  description: string
  skillIds: string[]
}

export interface SkillInput {
  name: string
  category: string
}

export interface CharacterInput {
  name: string
  type: string
  specialFeature: string
  description: string
}

export interface Character {
  id: string
  name: string
  type: string
  specialFeature: string
  description: string
}
