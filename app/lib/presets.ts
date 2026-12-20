import {
  Code,
  Server,
  Coffee,
  Flame,
  Database,
  FileJson,
  FileCode,
  Layers,
  Palette,
  GitBranch,
  Atom,
  LayoutGrid,
  Library,
  Monitor,
  Workflow,
  Settings,
  Network,
  Cloud,
  Globe,
  Cpu,
  Brain,
  Bot,
  LineChart,
  Smartphone,
  Shield,
  TestTube,
  Microscope,
  Binary,
  Blocks,
  Puzzle,
  Lightbulb,
  Zap,
  Wrench,
} from "lucide-react"

export const skillIcons = {
  // Programming Languages
  "Python": { icon: "Code" },
  "JavaScript": { icon: "FileJson" },
  "TypeScript": { icon: "FileCode" },
  "Java": { icon: "Coffee" },
  "C++": { icon: "Code" },
  "Ruby": { icon: "Code" },
  "PHP": { icon: "Code" },
  "Go": { icon: "Code" },
  "Rust": { icon: "Code" },
  "Swift": { icon: "Code" },
  "Kotlin": { icon: "Code" },

  // Frontend
  "HTML": { icon: "FileCode" },
  "CSS": { icon: "Palette" },
  "React": { icon: "Atom" },
  "Vue.js": { icon: "Code" },
  "Angular": { icon: "Code" },
  "Svelte": { icon: "Code" },
  "Next.js": { icon: "Code" },
  "Bootstrap": { icon: "Layers" },
  "Tailwind": { icon: "Palette" },
  "MUI": { icon: "LayoutGrid" },
  "Redux": { icon: "Library" },

  // Backend
  "Node.js": { icon: "FileJson" },
  "Express": { icon: "Server" },
  "Django": { icon: "Server" },
  "Flask": { icon: "Server" },
  "Spring Boot": { icon: "Flame" },
  "Laravel": { icon: "Server" },
  "FastAPI": { icon: "Zap" },
  "GraphQL": { icon: "Binary" },
  "REST": { icon: "Network" },

  // Database
  "SQL": { icon: "Database" },
  "PostgreSQL": { icon: "Database" },
  "MongoDB": { icon: "Database" },
  "MySQL": { icon: "Database" },
  "Redis": { icon: "Database" },
  "Firebase": { icon: "Database" },
  "Elasticsearch": { icon: "Database" },

  // DevOps & Cloud
  "Git": { icon: "GitBranch" },
  "Docker": { icon: "Workflow" },
  "Kubernetes": { icon: "Blocks" },
  "AWS": { icon: "Cloud" },
  "Azure": { icon: "Cloud" },
  "GCP": { icon: "Cloud" },
  "CI/CD": { icon: "Settings" },
  "Linux": { icon: "Monitor" },
  "Nginx": { icon: "Server" },
  "Apache": { icon: "Server" },

  // AI & ML
  "Machine Learning": { icon: "Brain" },
  "Deep Learning": { icon: "Brain" },
  "TensorFlow": { icon: "Brain" },
  "PyTorch": { icon: "Brain" },
  "NLP": { icon: "Bot" },
  "Computer Vision": { icon: "Monitor" },
  "Data Science": { icon: "LineChart" },

  // Mobile
  "React Native": { icon: "Smartphone" },
  "Flutter": { icon: "Smartphone" },
  "iOS": { icon: "Smartphone" },
  "Android": { icon: "Smartphone" },

  // Security
  "Cybersecurity": { icon: "Shield" },
  "Penetration Testing": { icon: "Shield" },
  "Cryptography": { icon: "Shield" },
  "Security Auditing": { icon: "Shield" },

  // Testing
  "Unit Testing": { icon: "TestTube" },
  "Integration Testing": { icon: "TestTube" },
  "E2E Testing": { icon: "TestTube" },
  "Jest": { icon: "TestTube" },
  "Cypress": { icon: "TestTube" },

  // Other
  "Agile": { icon: "Puzzle" },
  "Scrum": { icon: "Puzzle" },
  "Problem Solving": { icon: "Lightbulb" },
  "System Design": { icon: "Wrench" },
  "API Design": { icon: "Wrench" },
  "Technical Writing": { icon: "FileCode" },
}

export const skillCategories = [
  "Backend Development",
  "Frontend Development",
  "Full Stack Development",
  "Mobile Development",
  "DevOps & Cloud",
  "Database Management",
  "AI & Machine Learning",
  "Data Science & Analytics",
  "Cybersecurity",
  "Software Testing",
  "UI/UX Design",
  "System Architecture",
  "Game Development",
  "Embedded Systems",
  "Blockchain Development",
  "IoT Development",
  "Quality Assurance",
  "Project Management",
  "Technical Leadership",
  "Research & Development"
]

// Default icon for skills not in the preset list
export const defaultSkillIcon = "Code" 