"use client";

import { useEffect, useRef, useState } from "react";
import type { PortfolioData } from "@/app/data";
import type { LauncherId, ViewerPayload } from "@/components/desktop/window";
import { isHttpUrl } from "@/components/desktop/icons";
import { buildRecents } from "@/components/desktop/recents";

type Line = { kind: "input" | "output" | "error" | "system"; text: string; prompt?: string };

interface TerminalAppProps {
  data: PortfolioData;
  chatAvailable: boolean;
  resumeHref: string;
  onOpen: (app: LauncherId) => void;
  onOpenBrowser: (url: string, title?: string) => void;
  onOpenViewer: (viewer: ViewerPayload, title: string) => void;
}

type VFile = { kind: "file"; content: string; open?: () => void };
type VDir = { kind: "dir"; children: Record<string, VNode> };
type VNode = VFile | VDir;

const APP_COMMANDS: Record<string, LauncherId> = {
  about: "about",
  skills: "skills",
  projects: "projects",
  portfolio: "projects",
  experience: "experience",
  work: "experience",
  education: "experience",
  contact: "contact",
  recents: "recents",
  recent: "recents",
  explorer: "recents",
  finder: "recents",
  browser: "browser",
  web: "browser",
  mail: "mail",
  email: "mail",
  cv: "pdf",
  resume: "pdf",
  pdf: "pdf",
  terminal: "terminal",
  chat: "chat",
  assistant: "chat",
};

const MANUAL: Record<string, string> = {
  ls: "ls [-l] [-a] [dir] — list the files in a folder.",
  cd: "cd [dir] — change the current folder. Use 'cd ..' to go up.",
  pwd: "pwd — print the full path of the current folder.",
  cat: "cat <file> — print the content of a file.",
  tree: "tree — print the folder tree from the current folder.",
  open: "open <app|file> — open an app, a folder, or a file in its app.",
  recents: "recents — list recent items from the portfolio data.",
  mail: "mail — open the Mail app and write to the portfolio owner.",
  neofetch: "neofetch — show system and portfolio info.",
  man: "man <command> — show a short manual for a command.",
  clear: "clear — clear the terminal screen.",
  history: "history — show the commands you ran.",
};

const NEOFETCH_ART = [
  "    .-''''-.      ",
  "   /  o  o  \\     ",
  "  |    __    |    ",
  "   \\  \\__/  /     ",
  "    '-....-'      ",
  "    /|    |\\      ",
  "   / |____| \\     ",
];

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function dir(children: Record<string, VNode>): VDir {
  return { kind: "dir", children };
}

function file(content: string, open?: () => void): VFile {
  return { kind: "file", content, open };
}

function resolveParts(input: string, cwd: string[]): string[] {
  const clean = input.trim();
  let base: string[];
  let rest: string;
  if (!clean || clean === "~" || clean === "/") {
    base = [];
    rest = "";
  } else if (clean.startsWith("~/")) {
    base = [];
    rest = clean.slice(2);
  } else if (clean.startsWith("/")) {
    base = [];
    rest = clean.slice(1);
  } else {
    base = [...cwd];
    rest = clean;
  }
  const out = [...base];
  for (const part of rest.split("/").filter(Boolean)) {
    if (part === ".") continue;
    if (part === "..") {
      out.pop();
      continue;
    }
    out.push(part);
  }
  return out;
}

function nodeAt(home: VDir, parts: string[]): VNode | null {
  let node: VNode = home;
  for (const part of parts) {
    if (node.kind !== "dir") return null;
    const next: VNode | undefined = node.children[part];
    if (!next) return null;
    node = next;
  }
  return node;
}

function listDir(directory: VDir, showAll: boolean) {
  return Object.entries(directory.children)
    .filter(([name]) => showAll || !name.startsWith("."))
    .sort(([nameA, nodeA], [nameB, nodeB]) => {
      const dirA = nodeA.kind === "dir" ? 0 : 1;
      const dirB = nodeB.kind === "dir" ? 0 : 1;
      return dirA - dirB || nameA.localeCompare(nameB);
    });
}

export function TerminalApp({
  data,
  chatAvailable,
  resumeHref,
  onOpen,
  onOpenBrowser,
  onOpenViewer,
}: TerminalAppProps) {
  const { profile } = data;
  const [lines, setLines] = useState<Line[]>(() => {
    const recents = buildRecents(data).slice(0, 4);
    return [
      { kind: "system", text: `${profile.name} · gen-sh` },
      { kind: "system", text: "Type 'help' for commands. Try 'ls', 'recents', or 'neofetch'." },
      { kind: "output", text: "" },
      { kind: "output", text: "Recent items:" },
      ...recents.map((entry) => ({
        kind: "output" as const,
        text: `  ${entry.name.padEnd(24)} ${entry.kind}`,
      })),
      { kind: "output", text: "" },
    ];
  });
  const [path, setPath] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const promptPath = path.length ? `~/${path.join("/")}` : "~";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const makeHome = (): VDir => {
    const aboutText = [profile.description, profile.about]
      .map((part) => part.trim())
      .filter(Boolean)
      .join("\n\n");

    const profileJson = JSON.stringify(
      {
        name: profile.name,
        title: profile.title,
        location: profile.location,
        experience: profile.facts.experience,
        education: profile.facts.education,
        availability: profile.facts.availability,
        contact: profile.contact,
      },
      null,
      2,
    );

    const skillFiles: Record<string, VNode> = {};
    data.skills.categories.forEach((category, index) => {
      if (!category.title.trim() || category.skills.length === 0) return;
      const name = `${slugify(category.title) || "skills"}.md`;
      skillFiles[name] = file(
        [
          `# ${category.title}`,
          "",
          ...category.skills.map(
            (skill) => `- ${skill.name}${skill.level ? ` (${skill.level})` : ""}`,
          ),
        ].join("\n"),
        () => onOpenViewer({ type: "skills", categoryIndex: index }, category.title),
      );
    });

    const projectFiles: Record<string, VNode> = {};
    const allProjects = [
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
    ];
    allProjects.forEach(({ project, source, index }) => {
      const view = isHttpUrl(project.links.view) ? project.links.view.trim() : "";
      const repo = isHttpUrl(project.links.source) ? project.links.source.trim() : "";
      const ext = view ? "web" : repo ? "git" : "project";
      const name = `${slugify(project.title) || "project"}.${ext}`;
      const content = [
        `# ${project.title}`,
        "",
        project.longDescription || project.description,
        "",
        ...(view ? [`Live:   ${view}`] : []),
        ...(repo ? [`Source: ${repo}`] : []),
        ...(project.features.length
          ? ["", "Features:", ...project.features.map((feature) => `  - ${feature}`)]
          : []),
        ...(project.skills.length ? ["", `Skills: ${project.skills.join(", ")}`] : []),
      ].join("\n");
      projectFiles[name] = file(
        content,
        view
          ? () => onOpenBrowser(view, project.title)
          : repo
            ? () => onOpenBrowser(repo, `${project.title} · GitHub`)
            : () => onOpenViewer({ type: "project", source, index }, project.title),
      );
    });

    const workText =
      data.experience.work
        .map(
          (item) =>
            `${item.period}  ${item.role}${item.company ? ` @ ${item.company}` : ""}\n${item.description}`,
        )
        .join("\n\n") || "No work experience yet.";
    const educationText =
      data.experience.education
        .map(
          (item) =>
            `${item.period}  ${item.degree}${item.institution ? ` @ ${item.institution}` : ""}\n${item.description}`,
        )
        .join("\n\n") || "No education yet.";

    const contactLines = [
      profile.contact.email && `email:    ${profile.contact.email}`,
      profile.contact.phone && `phone:    ${profile.contact.phone}`,
      profile.contact.location && `location: ${profile.contact.location}`,
      ...profile.socialLinks
        .filter((link) => link.platform.trim() && isHttpUrl(link.url))
        .map((link) => `${link.platform.toLowerCase()}: ${link.url}`),
    ].filter(Boolean) as string[];

    const contactText = [...contactLines, "", "Run 'mail' to open the Mail app."].join("\n");

    const recentFiles: Record<string, VNode> = {};
    buildRecents(data).forEach((entry) => {
      const target = entry.target;
      let open: (() => void) | undefined;
      if (target.app === "browser") open = () => onOpenBrowser(target.url, target.title);
      else if (target.app === "viewer") open = () => onOpenViewer(target.viewer, target.title);
      else open = () => onOpen("pdf");
      recentFiles[entry.name] = file(
        `${entry.name} — ${entry.kind}\n\n${entry.detail}`,
        open,
      );
    });

    return dir({
      ".bashrc": file(
        [
          "# ~/.bashrc — visitor shell",
          "export USER=visitor",
          "export PS1='visitor@gen-os:\\w\\$ '",
          "alias recents='ls ~/recents'",
          "alias ll='ls -l'",
        ].join("\n"),
      ),
      about: dir({
        "README.md": file(aboutText || "Nothing here yet.", () =>
          onOpenViewer({ type: "about" }, "about.md"),
        ),
        "profile.json": file(profileJson),
      }),
      skills: dir(skillFiles),
      projects: dir(projectFiles),
      experience: dir({
        "work.md": file(workText, () => onOpenViewer({ type: "work" }, "work.md")),
        "education.md": file(educationText, () =>
          onOpenViewer({ type: "education" }, "education.md"),
        ),
      }),
      contact: dir({
        "contact.txt": file(contactText, () => onOpen("contact")),
      }),
      recents: dir(recentFiles),
      "cv.pdf": file(
        resumeHref
          ? `${profile.name} — curriculum vitae (PDF).\nRun 'open cv.pdf' to view it.`
          : "No CV uploaded yet. Upload a PDF CV in the admin Profile section.",
        () => onOpen("pdf"),
      ),
    });
  };

  const run = (raw: string) => {
    const command = raw.trim();
    const next: Line[] = [{ kind: "input", text: command, prompt: promptPath }];
    const push = (text: string, kind: Line["kind"] = "output") => {
      text.split("\n").forEach((part) => next.push({ kind, text: part }));
    };

    const commit = (nextPath?: string[]) => {
      setLines((prev) => [...prev, ...next]);
      if (nextPath) setPath(nextPath);
      setHistory((prev) => [...prev, command]);
      setHistoryIndex(-1);
    };

    if (!command) {
      setLines((prev) => [...prev, ...next]);
      return;
    }

    const tokens = command.split(/\s+/);
    const name = (tokens[0] ?? "").toLowerCase();
    const args = tokens.slice(1);
    const arg = args.join(" ").trim();
    const home = makeHome();

    const openApp = (target: LauncherId, label: string) => {
      if (target === "terminal") {
        push("This is already a terminal.", "system");
        return;
      }
      if (target === "chat" && !chatAvailable) {
        push("AI chat is turned off. Try 'mail' to send a message.", "error");
        return;
      }
      onOpen(target);
      push(`Opening ${label}…`, "system");
    };

    switch (name) {
      case "help":
        push(
          [
            "help                   show this help",
            "ls [-l] [-a] [dir]     list files in a folder",
            "cd [dir]               change folder (cd .. to go up)",
            "pwd                    print working folder",
            "cat <file>             show file content",
            "tree                   show the folder tree",
            "recents                recent items from the portfolio",
            "open <app|file>        open an app, folder or file",
            "mail                   open the Mail app",
            "whoami                 short intro",
            "about / skills / projects / experience / contact",
            "cv                     open the CV in the PDF viewer",
            chatAvailable ? "chat                   open the AI assistant" : "",
            "neofetch / uname / date / history / man <cmd> / clear",
            "whois / traceroute / ping / nslookup <host>  network tools",
          ]
            .filter(Boolean)
            .join("\n"),
        );
        commit();
        break;

      case "pwd":
        push(`/home/visitor${path.length ? `/${path.join("/")}` : ""}`);
        commit();
        break;

      case "ls": {
        const showAll = args.some((token) => token.startsWith("-") && token.includes("a"));
        const long = args.some((token) => token.startsWith("-") && token.includes("l"));
        const dirArg = args.find((token) => !token.startsWith("-")) ?? "";
        const parts = resolveParts(dirArg, path);
        const node = nodeAt(home, parts);
        if (!node) {
          push(`ls: cannot access '${dirArg || "."}': No such file or directory`, "error");
        } else if (node.kind === "file") {
          push(parts[parts.length - 1] ?? ".");
        } else {
          const entries = listDir(node, showAll);
          if (long) {
            const rows = entries.map(
              ([entryName, entryNode]) =>
                `${entryNode.kind === "dir" ? "drwxr-xr-x" : "-rw-r--r--"}  ${entryName}${entryNode.kind === "dir" ? "/" : ""}`,
            );
            push(rows.join("\n") || "");
          } else {
            push(
              entries
                .map(([entryName, entryNode]) => `${entryName}${entryNode.kind === "dir" ? "/" : ""}`)
                .join("  ") || "",
            );
          }
        }
        commit();
        break;
      }

      case "cd": {
        const target = args[0] ?? "~";
        const parts = resolveParts(target, path);
        const node = nodeAt(home, parts);
        if (!node) {
          push(`cd: no such file or directory: ${target}`, "error");
          commit();
        } else if (node.kind === "file") {
          push(`cd: not a directory: ${target}`, "error");
          commit();
        } else {
          commit(parts);
        }
        break;
      }

      case "cat": {
        if (args.length === 0) {
          push("cat: missing operand", "error");
          commit();
          break;
        }
        args.forEach((target) => {
          const node = nodeAt(home, resolveParts(target, path));
          if (!node) push(`cat: ${target}: No such file or directory`, "error");
          else if (node.kind === "dir") push(`cat: ${target}: Is a directory`, "error");
          else push(node.content);
        });
        commit();
        break;
      }

      case "tree": {
        const node = nodeAt(home, path);
        if (!node || node.kind !== "dir") {
          push("tree: not a folder", "error");
          commit();
          break;
        }
        const rows: string[] = ["."];
        const walk = (current: VDir, prefix: string, depth: number) => {
          if (depth > 3) return;
          const entries = listDir(current, false);
          entries.forEach(([entryName, entryNode], entryIndex) => {
            const last = entryIndex === entries.length - 1;
            rows.push(
              `${prefix}${last ? "└── " : "├── "}${entryName}${entryNode.kind === "dir" ? "/" : ""}`,
            );
            if (entryNode.kind === "dir") walk(entryNode, `${prefix}${last ? "    " : "│   "}`, depth + 1);
          });
        };
        walk(node, "", 0);
        push(rows.join("\n"));
        commit();
        break;
      }

      case "recents": {
        push(
          buildRecents(data)
            .map((entry, index) => `${index + 1}. ${entry.name} — ${entry.kind}: ${entry.detail}`)
            .join("\n"),
        );
        push("Open one with: open recents/<file>", "system");
        commit();
        break;
      }

      case "open": {
        if (!arg) {
          push("open: missing operand", "error");
          commit();
          break;
        }
        const appTarget = APP_COMMANDS[arg.toLowerCase()];
        if (appTarget) {
          openApp(appTarget, arg.toLowerCase());
          commit();
          break;
        }
        const parts = resolveParts(arg, path);
        const node = nodeAt(home, parts);
        if (!node) {
          push(`open: ${arg}: No such file or directory`, "error");
        } else if (node.kind === "dir") {
          const top = parts[0] ? APP_COMMANDS[parts[0].toLowerCase()] : undefined;
          if (top && parts.length === 1) openApp(top, arg);
          else push(`open: ${arg}: Nothing to open here. Try 'cd ${arg}'.`, "error");
        } else if (node.open) {
          node.open();
          push(`Opening ${arg}…`, "system");
        } else {
          push(`open: ${arg}: No app is linked to this file. Try 'cat ${arg}'.`, "error");
        }
        commit();
        break;
      }

      case "mail":
      case "email":
        openApp("mail", "Mail");
        commit();
        break;

      case "browser":
      case "web":
        openApp("browser", "Browser");
        commit();
        break;

      case "whoami":
        push(
          [
            `${profile.name}${profile.title ? ` — ${profile.title}` : ""}`,
            profile.location,
            profile.facts.availability,
          ]
            .filter(Boolean)
            .join("\n"),
        );
        commit();
        break;

      case "about":
        push(
          [profile.description, profile.about].filter((part) => part.trim()).join("\n") ||
            "Nothing here yet.",
        );
        commit();
        break;

      case "skills":
        push(
          data.skills.categories
            .map(
              (category) =>
                `${category.title}: ${category.skills
                  .map((skill) => `${skill.name}${skill.level ? ` (${skill.level})` : ""}`)
                  .join(", ")}`,
            )
            .join("\n") || "No skills yet.",
        );
        commit();
        break;

      case "projects":
        push(
          [
            ...data.projects.featured.map(
              (project, index) => `${index + 1}. ${project.title} — ${project.description}`,
            ),
            ...data.projects.additional.map(
              (project, index) =>
                `${data.projects.featured.length + index + 1}. ${project.title} — ${project.description}`,
            ),
          ].join("\n") || "No projects yet.",
        );
        push("Run 'open projects' to browse them, or 'ls projects'.", "system");
        commit();
        break;

      case "experience":
      case "work":
        push(
          data.experience.work
            .map((item) => `${item.period.padEnd(14)} ${item.role} @ ${item.company}`)
            .join("\n") || "No work experience yet.",
        );
        commit();
        break;

      case "education":
        push(
          data.experience.education
            .map((item) => `${item.period.padEnd(14)} ${item.degree} @ ${item.institution}`)
            .join("\n") || "No education yet.",
        );
        commit();
        break;

      case "contact": {
        const rows = [
          profile.contact.email && `email:    ${profile.contact.email}`,
          profile.contact.phone && `phone:    ${profile.contact.phone}`,
          profile.contact.location && `location: ${profile.contact.location}`,
          ...profile.socialLinks
            .filter((link) => link.platform.trim() && isHttpUrl(link.url))
            .map((link) => `${link.platform.toLowerCase()}: ${link.url}`),
        ].filter(Boolean) as string[];
        push(rows.join("\n") || "No contact details yet.");
        commit();
        break;
      }

      case "socials":
        push(
          profile.socialLinks
            .filter((link) => link.platform.trim() && isHttpUrl(link.url))
            .map((link) => `${link.platform}: ${link.url}`)
            .join("\n") || "No social links yet.",
        );
        commit();
        break;

      case "cv":
      case "resume":
      case "pdf":
        push(resumeHref ? "Opening CV in the PDF viewer…" : "No CV uploaded yet. Opening the PDF viewer.", resumeHref ? "system" : "error");
        onOpen(resumeHref ? "resume" : "pdf");
        commit();
        break;

      case "chat":
        if (chatAvailable) {
          push("Opening AI assistant…", "system");
          onOpen("chat");
        } else {
          push("AI chat is turned off. Run 'mail' to send a message.", "error");
        }
        commit();
        break;

      case "neofetch": {
        const info = [
          "visitor@gen-os",
          "-----------------",
          "OS: Gen-OS (Next.js)",
          `Host: ${profile.name}`,
          "Shell: gen-sh",
          `Location: ${profile.location || "—"}`,
          "Terminal: ~/terminal",
        ];
        const total = Math.max(NEOFETCH_ART.length, info.length);
        push(
          Array.from({ length: total }, (_, index) => `${(NEOFETCH_ART[index] ?? " ".repeat(19))}  ${info[index] ?? ""}`).join("\n"),
        );
        commit();
        break;
      }

      case "uname":
        push(
          args.includes("-a")
            ? "Gen-OS gen-os 6.1.0-web #1 SMP visitor@gen-os"
            : "Gen-OS",
        );
        commit();
        break;

      case "man":
        if (!args[0]) push("What manual page do you want?", "error");
        else push(MANUAL[args[0].toLowerCase()] ?? `No manual entry for ${args[0]}`, MANUAL[args[0].toLowerCase()] ? "output" : "error");
        commit();
        break;

      case "history":
        push(history.map((item, index) => `${String(index + 1).padStart(4)}  ${item}`).join("\n") || "No commands yet.");
        commit();
        break;

      case "date":
        push(new Date().toString());
        commit();
        break;

      case "echo":
        push(arg);
        commit();
        break;

      case "sudo":
        push("visitor is not in the sudoers file. This incident will be reported.", "error");
        commit();
        break;

      case "exit":
      case "logout":
        push("This shell runs in a window. Use the close button to exit.", "system");
        commit();
        break;

      case "clear":
        setLines([]);
        setHistory((prev) => [...prev, command]);
        setHistoryIndex(-1);
        break;

      case "whois": {
        const host = arg || "example.com";
        push(
          [
            `Domain Name: ${host.toUpperCase()}`,
            "Registrar: Example Registrar, Inc.",
            "Created: 2010-06-15",
            "Expires: 2027-06-15",
            "Name Server: NS1.EXAMPLE.COM",
            "Name Server: NS2.EXAMPLE.COM",
            "Status: clientTransferProhibited",
          ].join("\n"),
        );
        commit();
        break;
      }

      case "traceroute": {
        const host = arg || "example.com";
        push(
          [
            `traceroute to ${host}, 30 hops max`,
            " 1  192.168.1.1  1.2 ms",
            " 2  10.0.0.1  5.4 ms",
            " 3  isp-gw.net  12.3 ms",
            " 4  core-router.net  18.7 ms",
            ` 5  ${host}  30.5 ms`,
          ].join("\n"),
        );
        commit();
        break;
      }

      case "ping": {
        const host = arg || "example.com";
        push(
          [
            `PING ${host}: 56 data bytes`,
            `64 bytes from ${host}: icmp_seq=1 ttl=57 time=24.2 ms`,
            `64 bytes from ${host}: icmp_seq=2 ttl=57 time=23.9 ms`,
            `64 bytes from ${host}: icmp_seq=3 ttl=57 time=24.1 ms`,
            ``,
            `--- ${host} ping statistics ---`,
            "3 packets transmitted, 3 received, 0% packet loss",
          ].join("\n"),
        );
        commit();
        break;
      }

      case "nslookup": {
        const host = arg || "example.com";
        push(
          [
            "Server:  8.8.8.8",
            "Address: 8.8.8.8#53",
            "",
            `Name:    ${host}`,
            "Address: 93.184.216.34",
          ].join("\n"),
        );
        commit();
        break;
      }

      default:
        push(`command not found: ${name}. Type 'help' for a list.`, "error");
        commit();
    }
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-zinc-950 font-mono text-[13px] leading-6 text-zinc-200"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-4" ref={scrollRef}>
        {lines.map((line, index) => {
          if (line.kind === "input") {
            return (
              <div key={index} className="break-words">
                <span className="text-emerald-400">visitor@gen-os</span>
                <span className="text-zinc-500">:</span>
                <span className="text-sky-400">{line.prompt ?? "~"}</span>
                <span className="text-zinc-500">$ </span>
                <span className="text-zinc-100">{line.text}</span>
              </div>
            );
          }
          return (
            <div
              className={`whitespace-pre-wrap break-words ${
                line.kind === "error"
                  ? "text-rose-400"
                  : line.kind === "system"
                    ? "text-zinc-500"
                    : "text-zinc-300"
              }`}
              key={index}
            >
              {line.text}
            </div>
          );
        })}
      </div>
      <form
        className="flex items-center gap-2 border-t border-zinc-800 px-4 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          run(input);
          setInput("");
        }}
      >
        <span className="shrink-0 truncate text-emerald-400">
          visitor@gen-os<span className="text-zinc-500">:</span>
          <span className="text-sky-400">{promptPath}</span>
          <span className="text-zinc-500">$</span>
        </span>
        <input
          aria-label="Terminal command"
          autoCapitalize="off"
          autoComplete="off"
          autoFocus
          className="min-w-0 flex-1 bg-transparent text-zinc-100 outline-none placeholder:text-zinc-600"
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              if (!history.length) return;
              const nextIndex =
                historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1);
              setHistoryIndex(nextIndex);
              setInput(history[nextIndex] ?? "");
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              if (historyIndex < 0) return;
              const nextIndex = historyIndex + 1;
              if (nextIndex >= history.length) {
                setHistoryIndex(-1);
                setInput("");
              } else {
                setHistoryIndex(nextIndex);
                setInput(history[nextIndex] ?? "");
              }
            }
          }}
          placeholder="type a command…"
          ref={inputRef}
          spellCheck={false}
          value={input}
        />
      </form>
    </div>
  );
}
