import type { PortfolioData } from "@/app/data";
import { isHttpUrl } from "@/components/desktop/icons";
import type { ViewerPayload } from "@/components/desktop/window";

export type RecentTarget =
  | { app: "viewer"; viewer: ViewerPayload; title: string }
  | { app: "browser"; url: string; title: string }
  | { app: "pdf" };

export type RecentEntry = {
  id: string;
  name: string;
  kind: string;
  detail: string;
  target: RecentTarget;
};

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildRecents(data: PortfolioData): RecentEntry[] {
  const entries: RecentEntry[] = [];

  const projects = [
    ...data.projects.featured.map((project, index) => ({
      project,
      source: "featured" as const,
      index,
    })),
    ...data.projects.additional.map((project, index) => ({
      project,
      source: "additional" as const,
      index,
    })),
  ].slice(0, 3);

  projects.forEach(({ project, source, index }) => {
    const view = isHttpUrl(project.links.view) ? project.links.view.trim() : "";
    const repo = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
    const slug = slugify(project.title) || "project";
    const id = `project-${source}-${index}`;
    if (view) {
      entries.push({
        id,
        name: `${slug}.web`,
        kind: "Web project",
        detail: project.description || project.longDescription,
        target: { app: "browser", url: view, title: project.title },
      });
    } else if (repo) {
      entries.push({
        id,
        name: `${slug}.git`,
        kind: "GitHub project",
        detail: project.description || project.longDescription,
        target: { app: "browser", url: repo, title: `${project.title} · GitHub` },
      });
    } else {
      entries.push({
        id,
        name: `${slug}.project`,
        kind: "Local project",
        detail: project.description || project.longDescription,
        target: {
          app: "viewer",
          viewer: { type: "project", source, index },
          title: project.title,
        },
      });
    }
  });

  entries.push({
    id: "about",
    name: "README.md",
    kind: "About me",
    detail: data.profile.description || data.profile.about,
    target: { app: "viewer", viewer: { type: "about" }, title: "about.md" },
  });

  const firstWork = data.experience.work[0];
  if (firstWork) {
    entries.push({
      id: "work",
      name: "work.md",
      kind: "Experience",
      detail: `${firstWork.role}${firstWork.company ? ` at ${firstWork.company}` : ""}${firstWork.period ? ` (${firstWork.period})` : ""}`,
      target: { app: "viewer", viewer: { type: "work" }, title: "work.md" },
    });
  }

  const categoryIndex = data.skills.categories.findIndex(
    (category) => category.title.trim() && category.skills.length > 0,
  );
  if (categoryIndex >= 0) {
    const category = data.skills.categories[categoryIndex];
    entries.push({
      id: "skills",
      name: "skills.md",
      kind: "Skills",
      detail: `${category.title}: ${category.skills
        .slice(0, 4)
        .map((skill) => skill.name)
        .join(", ")}`,
      target: {
        app: "viewer",
        viewer: { type: "skills", categoryIndex },
        title: "skills.md",
      },
    });
  }

  entries.push({
    id: "cv",
    name: "cv.pdf",
    kind: "PDF document",
    detail: `${data.profile.name} — curriculum vitae.`,
    target: { app: "pdf" },
  });

  return entries;
}
