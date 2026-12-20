"use client";

import {
  Check,
  ExternalLink,
  FileText,
  Github,
} from "lucide-react";
import type { PortfolioData } from "@/app/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AboutApp,
  ContactApp,
  ExperienceApp,
  SkillsApp,
  SmartImage,
} from "@/components/desktop/apps";
import { PdfViewerApp } from "@/components/desktop/pdf-viewer-app";
import { isHttpUrl } from "@/components/desktop/icons";
import type { ViewerPayload } from "@/components/desktop/window";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
      {children}
    </p>
  );
}

function ProjectDetailApp({
  data,
  source,
  index,
  onOpenBrowser,
}: {
  data: PortfolioData;
  source: "featured" | "additional";
  index: number;
  onOpenBrowser: (url: string, title?: string) => void;
}) {
  const project = data.projects[source][index];

  if (!project) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <FileText aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">Project not found</p>
        <p className="max-w-xs text-xs leading-5 text-muted-foreground">
          This project is no longer in the portfolio.
        </p>
      </div>
    );
  }

  const view = isHttpUrl(project.links.view) ? project.links.view.trim() : "";
  const repo = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
  const techGroups = [
    { label: "Frontend", items: project.technologies.frontend },
    { label: "Backend", items: project.technologies.backend },
    { label: "Services", items: project.technologies.services },
  ].filter((group) => group.items.length > 0);

  return (
    <article className="space-y-5 p-5 sm:p-7">
      <div>
        <SectionLabel>project</SectionLabel>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">{project.title}</h2>
      </div>
      <div className="relative aspect-video overflow-hidden rounded-xl border bg-muted">
        <SmartImage
          alt={project.images[0]?.alt || project.title}
          src={project.images[0]?.src ?? ""}
        />
      </div>
      <p className="text-sm leading-7 text-muted-foreground">
        {project.longDescription || project.description}
      </p>
      {project.features.length > 0 && (
        <div className="space-y-2">
          <SectionLabel>Features</SectionLabel>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {project.features.map((feature, featureIndex) => (
              <li className="flex items-start gap-2 text-sm" key={featureIndex}>
                <Check aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
      {project.skills.length > 0 && (
        <div className="space-y-2">
          <SectionLabel>Skills</SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {project.skills.map((skill) => (
              <Badge key={skill} variant="secondary">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      )}
      {techGroups.length > 0 && (
        <div className="space-y-2">
          <SectionLabel>Tech stack</SectionLabel>
          <div className="grid gap-2 sm:grid-cols-3">
            {techGroups.map((group) => (
              <div className="rounded-lg border bg-background/60 p-3" key={group.label}>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {group.label}
                </p>
                <p className="mt-1 text-xs leading-5">{group.items.join(", ")}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {view && (
          <Button onClick={() => onOpenBrowser(view, project.title)} size="sm" type="button">
            <ExternalLink className="h-3.5 w-3.5" /> Open live site
          </Button>
        )}
        {repo && (
          <Button
            onClick={() => onOpenBrowser(repo, `${project.title} · GitHub`)}
            size="sm"
            type="button"
            variant="outline"
          >
            <Github className="h-3.5 w-3.5" /> View GitHub
          </Button>
        )}
        {!view && !repo && (
          <p className="text-xs text-muted-foreground">
            This project has no web link. Details are shown in this viewer.
          </p>
        )}
      </div>
    </article>
  );
}

interface ViewerAppProps {
  viewer: ViewerPayload;
  data: PortfolioData;
  resumeHref: string;
  onOpenBrowser: (url: string, title?: string) => void;
}

export function ViewerApp({ viewer, data, resumeHref, onOpenBrowser }: ViewerAppProps) {
  switch (viewer.type) {
    case "about":
      return <AboutApp data={data} />;
    case "skills": {
      const category = data.skills.categories[viewer.categoryIndex];
      return (
        <SkillsApp
          data={{
            ...data,
            skills: { categories: category ? [category] : [] },
          }}
        />
      );
    }
    case "work":
      return <ExperienceApp data={data} part="work" />;
    case "education":
      return <ExperienceApp data={data} part="education" />;
    case "project":
      return (
        <ProjectDetailApp
          data={data}
          index={viewer.index}
          onOpenBrowser={onOpenBrowser}
          source={viewer.source}
        />
      );
    case "contact-form":
      return <ContactApp data={data} />;
    case "resume":
      return (
        <PdfViewerApp
          data={data}
          fileName="cv.pdf"
          fileUrl={resumeHref || undefined}
          resumeHref={resumeHref}
        />
      );
  }
}
