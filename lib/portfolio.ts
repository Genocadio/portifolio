import { PortfolioData } from "@/types/portfolio"

export async function getPortfolioData(): Promise<PortfolioData> {
  try {
    const response = await fetch("/data/portfolio.json")
    if (!response.ok) {
      throw new Error("Failed to fetch portfolio data")
    }
    const data = await response.json()
    return data as PortfolioData
  } catch (error) {
    console.error("Error loading portfolio data:", error)
    throw error
  }
}

// Helper function to get icon component by name
export function getIconComponent(iconName: string) {
  const icons = {
    Github: "Github",
    Linkedin: "Linkedin",
    Twitter: "Twitter",
    Instagram: "Instagram",
    Code: "Code",
    Server: "Server",
    Coffee: "Coffee",
    Flame: "Flame",
    Database: "Database",
    FileJson: "FileJson",
    FileCode: "FileCode",
    Layers: "Layers",
    Palette: "Palette",
    GitBranch: "GitBranch",
    Atom: "Atom",
    LayoutGrid: "LayoutGrid",
    Library: "Library",
    Monitor: "Monitor",
    Workflow: "Workflow",
    Settings: "Settings",
    Network: "Network",
    Cloud: "Cloud",
    Globe: "Globe",
    Send: "Send",
    ChevronDown: "ChevronDown",
    ChevronLeft: "ChevronLeft",
    ChevronRight: "ChevronRight",
    ArrowRight: "ArrowRight",
    Briefcase: "Briefcase",
    GraduationCap: "GraduationCap",
    Mail: "Mail",
    Phone: "Phone",
    MapPin: "MapPin",
    Download: "Download",
    X: "X",
    Smile: "Smile",
  }

  return icons[iconName as keyof typeof icons] || null
} 