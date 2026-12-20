import type { PortfolioData } from "@/app/data";

export type GitHubRepository = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  language: string | null;
  topics: string[];
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
};

type PortfolioProject = PortfolioData["projects"]["featured"][number];

export function getGitHubUsername(input: string) {
  const value = input.trim();
  let username = value;

  if (value.includes("/") || value.includes("://")) {
    let url: URL;
    try {
      url = new URL(value.startsWith("http") ? value : `https://${value}`);
    } catch {
      throw new Error("Enter a GitHub username or a valid github.com profile URL.");
    }

    if (url.hostname.toLowerCase() !== "github.com") {
      throw new Error("Only github.com profile links are supported.");
    }

    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length !== 1) {
      throw new Error("Paste a GitHub profile URL, not a repository URL.");
    }
    username = segments[0];
  }

  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username)) {
    throw new Error("Enter a valid GitHub username or profile URL.");
  }

  return username;
}

function parseGitHubRepository(value: unknown): GitHubRepository | null {
  if (typeof value !== "object" || value === null) return null;
  const repository = value as Record<string, unknown>;
  if (
    typeof repository.id !== "number" ||
    typeof repository.name !== "string" ||
    typeof repository.full_name !== "string" ||
    typeof repository.html_url !== "string"
  ) {
    return null;
  }

  return {
    id: repository.id,
    name: repository.name,
    full_name: repository.full_name,
    html_url: repository.html_url,
    homepage: typeof repository.homepage === "string" ? repository.homepage : null,
    description: typeof repository.description === "string" ? repository.description : null,
    language: typeof repository.language === "string" ? repository.language : null,
    topics: Array.isArray(repository.topics)
      ? repository.topics.filter((topic): topic is string => typeof topic === "string")
      : [],
    stargazers_count:
      typeof repository.stargazers_count === "number" ? repository.stargazers_count : 0,
    forks_count: typeof repository.forks_count === "number" ? repository.forks_count : 0,
    fork: repository.fork === true,
  };
}

export async function fetchPublicRepositories(input: string): Promise<GitHubRepository[]> {
  const username = getGitHubUsername(input);
  const response = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&per_page=100`,
    {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
  );

  if (response.status === 404) {
    throw new Error(`No public GitHub account was found for "${username}".`);
  }
  if (response.status === 403) {
    throw new Error("GitHub's unauthenticated API limit was reached. Try again later.");
  }
  if (!response.ok) {
    throw new Error(`GitHub could not load repositories (HTTP ${response.status}).`);
  }

  const result: unknown = await response.json();
  if (!Array.isArray(result)) {
    throw new Error("GitHub returned an unexpected repository list.");
  }

  return result
    .map(parseGitHubRepository)
    .filter((repository): repository is GitHubRepository => repository !== null);
}

export function repositoryToProject(repository: GitHubRepository): PortfolioProject {
  const topics = Array.isArray(repository.topics)
    ? repository.topics.filter((topic) => typeof topic === "string")
    : [];
  const skills = [...new Set([repository.language, ...topics].filter((value): value is string => Boolean(value)))];
  const description =
    repository.description?.trim() || "Public repository imported from GitHub.";

  return {
    title: repository.name,
    description,
    longDescription: repository.description?.trim() ||
      "Add a project summary and outcomes before publishing this repository.",
    images: [
      {
        src: "/placeholder.jpg",
        alt: `${repository.name} project preview`,
      },
    ],
    skills,
    links: {
      view: repository.homepage?.trim() || repository.html_url,
      source: repository.html_url,
    },
    features: topics,
    technologies: {
      frontend: [],
      backend: [],
      services: [],
    },
  };
}
