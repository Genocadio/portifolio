import { strFromU8, unzipSync } from "fflate";
import type { PortfolioData } from "@/app/data";
import { isPortfolioData } from "@/app/data";

type CsvRow = Record<string, string>;
type ExperienceItem = PortfolioData["experience"]["work"][number];
type EducationItem = PortfolioData["experience"]["education"][number];

export type PortfolioImportResult = {
  portfolio: PortfolioData;
  summary: string;
};

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const SECTION_NAMES = new Set([
  "summary",
  "professional summary",
  "profile",
  "objective",
  "about",
  "experience",
  "work experience",
  "employment history",
  "education",
  "skills",
  "technical skills",
]);

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseCsv(text: string): CsvRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"' && cell.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);

  const headers = rows.shift()?.map(normalizeHeader) ?? [];
  return rows.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
  );
}

function field(row: CsvRow | undefined, ...names: string[]) {
  if (!row) return "";
  for (const name of names) {
    const value = row[normalizeHeader(name)]?.trim();
    if (value) return value;
  }
  return "";
}

function rowsFor(files: { name: string; text: string }[], filename: RegExp) {
  return files
    .filter((file) => filename.test(file.name.split("/").pop() ?? file.name))
    .flatMap((file) => parseCsv(file.text));
}

function periodFor(start: string, end: string) {
  if (start && end) return `${start} - ${end}`;
  if (start) return `${start} - Present`;
  return end;
}

function parseLinkedInFiles(files: { name: string; text: string }[], current: PortfolioData) {
  const profileRow = rowsFor(files, /profile\.csv$/i)[0];
  const positions = rowsFor(files, /positions?\.csv$/i)
    .map((row): ExperienceItem | null => {
      const role = field(row, "title", "position");
      const company = field(row, "company name", "company");
      if (!role && !company) return null;
      return {
        role: role || "Role not provided",
        company: company || "Company not provided",
        period: periodFor(field(row, "started on", "start date"), field(row, "finished on", "end date")),
        description: field(row, "description"),
      };
    })
    .filter((item): item is ExperienceItem => item !== null);
  const education = rowsFor(files, /education\.csv$/i)
    .map((row): EducationItem | null => {
      const institution = field(row, "school name", "institution", "school");
      const degree = [field(row, "degree name", "degree"), field(row, "field of study", "field")]
        .filter(Boolean)
        .join(" — ");
      if (!degree && !institution) return null;
      return {
        degree: degree || "Education",
        institution: institution || "Institution not provided",
        period: periodFor(field(row, "start date", "started on"), field(row, "end date", "finished on")),
        description: field(row, "notes", "description"),
      };
    })
    .filter((item): item is EducationItem => item !== null);
  const importedSkills = [...new Set(
    rowsFor(files, /skills\.csv$/i)
      .map((row) => field(row, "name", "skill"))
      .filter(Boolean),
  )];

  const firstName = field(profileRow, "first name", "given name");
  const lastName = field(profileRow, "last name", "family name");
  const name = [firstName, lastName].filter(Boolean).join(" ");
  const headline = field(profileRow, "headline", "title");
  const summary = field(profileRow, "summary", "about");
  const location = field(profileRow, "geo location", "location");
  const email = field(profileRow, "email address", "email");
  const found: string[] = [];

  if (name) found.push("name");
  if (headline) found.push("headline");
  if (summary) found.push("summary");
  if (positions.length) found.push(`${positions.length} work entries`);
  if (education.length) found.push(`${education.length} education entries`);
  if (importedSkills.length) found.push(`${importedSkills.length} skills`);
  if (email) found.push("email");
  if (!found.length) {
    throw new Error("No recognized LinkedIn profile, positions, education, or skills CSVs were found in this export.");
  }

  const categories = importedSkills.length
    ? [
        ...current.skills.categories.filter((category) => category.title !== "LinkedIn import"),
        {
          title: "LinkedIn import",
          skills: importedSkills.map((skill) => ({
            name: skill,
            level: "Listed on LinkedIn",
          })),
        },
      ]
    : current.skills.categories;

  return {
    portfolio: {
      ...current,
      profile: {
        ...current.profile,
        name: name || current.profile.name,
        title: headline || current.profile.title,
        location: location || current.profile.location,
        about: summary || current.profile.about,
        description: summary || current.profile.description,
        contact: {
          ...current.profile.contact,
          email: email || current.profile.contact.email,
          location: location || current.profile.contact.location,
        },
      },
      skills: { categories },
      experience: {
        work: positions.length ? positions : current.experience.work,
        education: education.length ? education : current.experience.education,
      },
    },
    summary: `Imported ${found.join(", ")} from LinkedIn CSV data.`,
  };
}

function heading(line: string) {
  const candidate = line.trim().replace(/[:\s]+$/, "").toLowerCase();
  return SECTION_NAMES.has(candidate) ? candidate : null;
}

function sectionText(lines: string[], names: string[]) {
  const sections: string[][] = [];
  let current: string[] | null = null;

  for (const line of lines) {
    const currentHeading = heading(line);
    if (currentHeading) {
      current = names.includes(currentHeading) ? [] : null;
      if (current) sections.push(current);
    } else if (current) {
      current.push(line);
    }
  }

  return sections.flat().join("\n").trim();
}

function parseResumeEntries(text: string, kind: "work"): ExperienceItem[];
function parseResumeEntries(text: string, kind: "education"): EducationItem[];
function parseResumeEntries(
  text: string,
  kind: "work" | "education",
): (ExperienceItem | EducationItem)[] {
  function fromBlock(lines: string[]): ExperienceItem | EducationItem | null {
    const datePattern = /\b(?:19|20)\d{2}\b(?:\s*[-–—]\s*(?:(?:19|20)\d{2}|present|current|now))?/i;
    const dateLine = lines.find((line) => datePattern.test(line)) ?? "";
    const period = dateLine.match(datePattern)?.[0] ?? "";
    const details = lines
      .map((line) => line.replace(datePattern, "").trim())
      .filter(Boolean);
    if (!details.length) return null;

    const description = details.slice(2).join(" ");
    if (kind === "work") {
      return {
        role: details[0],
        company: details[1] ?? "Company not provided",
        period,
        description,
      };
    }

    return {
      degree: details[0],
      institution: details[1] ?? "Institution not provided",
      period,
      description,
    };
  }

  let blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((block) => block.length > 1);
  const flatLines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const datePattern = /\b(?:19|20)\d{2}\b(?:\s*[-–—]\s*(?:(?:19|20)\d{2}|present|current|now))?/i;
  const dateIndexes = flatLines.flatMap((line, index) => datePattern.test(line) ? [index] : []);
  if (blocks.length === 1 && dateIndexes.length > 1) {
    blocks = dateIndexes.map((dateIndex, index) => {
      const start = index === 0 ? 0 : Math.max(dateIndexes[index - 1] + 1, dateIndex - 2);
      const end = index === dateIndexes.length - 1
        ? flatLines.length
        : Math.max(dateIndex + 1, dateIndexes[index + 1] - 2);
      return flatLines.slice(start, end);
    });
  }

  return blocks
    .map(fromBlock)
    .filter((entry): entry is ExperienceItem | EducationItem => entry !== null);
}

function parseResumeText(text: string, current: PortfolioData): PortfolioImportResult {
  const lines = text
    .replace(/\u00a0/g, " ")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim());
  const nonEmptyLines = lines.filter((line) => line.length > 0);
  const fullText = nonEmptyLines.join("\n");
  const email = fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const phone = fullText.match(/(?:\+\d[\d\s().-]{6,}\d|\b\d{3}[\d\s().-]{6,}\d\b)/)?.[0] ?? "";
  const nameIndex = nonEmptyLines.findIndex(
    (line) => !/@/.test(line) && line.length <= 80 && !heading(line),
  );
  const name = nameIndex >= 0 ? nonEmptyLines[nameIndex] : "";
  const title =
    nonEmptyLines
      .slice(nameIndex + 1)
      .find(
        (line) =>
          line.length <= 100 &&
          !/@/.test(line) &&
          !/^https?:\/\//i.test(line) &&
          !heading(line),
      ) ?? "";
  const summary = sectionText(lines, ["summary", "professional summary", "profile", "objective", "about"]);
  const skillsText = sectionText(lines, ["skills", "technical skills"]);
  const workText = sectionText(lines, ["experience", "work experience", "employment history"]);
  const educationText = sectionText(lines, ["education"]);
  const skills = [...new Set(skillsText.split(/[,\n;|•]/).map((skill) => skill.trim()).filter(Boolean))];
  const parsedEntries = parseResumeEntries(workText, "work");
  const parsedEducation = parseResumeEntries(educationText, "education");
  const work = parsedEntries.filter((entry): entry is ExperienceItem => "role" in entry);
  const education = parsedEducation.filter((entry): entry is EducationItem => "degree" in entry);
  const found: string[] = [];

  if (name) found.push("name");
  if (title) found.push("headline");
  if (email) found.push("email");
  if (phone) found.push("phone");
  if (summary) found.push("summary");
  if (skills.length) found.push(`${skills.length} skills`);
  if (work.length) found.push(`${work.length} work entries`);
  if (education.length) found.push(`${education.length} education entries`);
  if (!found.length) {
    throw new Error("No recognizable résumé details were found. Try a text-based PDF/DOCX or LinkedIn CSV export.");
  }

  const categories = skills.length
    ? [
        ...current.skills.categories.filter((category) => category.title !== "Résumé import"),
        {
          title: "Résumé import",
          skills: skills.map((skill) => ({ name: skill, level: "Listed on résumé" })),
        },
      ]
    : current.skills.categories;

  return {
    portfolio: {
      ...current,
      profile: {
        ...current.profile,
        name: name || current.profile.name,
        title: title || current.profile.title,
        about: summary || current.profile.about,
        description: summary || current.profile.description,
        contact: {
          ...current.profile.contact,
          email: email || current.profile.contact.email,
          phone: phone || current.profile.contact.phone,
        },
      },
      skills: { categories },
      experience: {
        work: work.length ? work : current.experience.work,
        education: education.length ? education : current.experience.education,
      },
    },
    summary: `Imported ${found.join(", ")} from résumé text.`,
  };
}

async function extractPdfText(file: File) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });
  const document = await loadingTask.promise;

  try {
    if (document.numPages > 40) {
      throw new Error("Résumé PDF is over the 40-page import limit.");
    }
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map<number, string[]>();

      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const y = Math.round(item.transform[5]);
        rows.set(y, [...(rows.get(y) ?? []), item.str]);
      }
      pages.push(
        [...rows.entries()]
          .sort(([first], [second]) => second - first)
          .map(([, row]) => row.join(" "))
          .join("\n"),
      );
    }
    return pages.join("\n");
  } finally {
    await loadingTask.destroy();
  }
}

export async function importPortfolioFile(file: File, current: PortfolioData): Promise<PortfolioImportResult> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File is too large. Choose a file smaller than 15 MB.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "zip") {
    const archive = unzipSync(new Uint8Array(await file.arrayBuffer()));
    const files = Object.entries(archive)
      .filter(([name]) => name.toLowerCase().endsWith(".csv"))
      .map(([name, content]) => ({ name, text: strFromU8(content) }));
    return parseLinkedInFiles(files, current);
  }

  if (extension === "csv") {
    return parseLinkedInFiles([{ name: file.name, text: await file.text() }], current);
  }

  if (extension === "json") {
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error("The selected JSON file is not valid JSON.");
    }
    if (!isPortfolioData(data)) {
      throw new Error("JSON import expects this portfolio's content format. For LinkedIn, choose the downloaded ZIP or its CSV files.");
    }
    return { portfolio: data, summary: "Loaded portfolio JSON as an editable draft." };
  }

  let text: string;
  if (extension === "pdf") {
    text = await extractPdfText(file);
  } else if (extension === "docx") {
    const mammoth = await import("mammoth/mammoth.browser.js");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    text = result.value;
  } else if (extension === "txt" || extension === "md") {
    text = await file.text();
  } else {
    throw new Error("Supported files: LinkedIn ZIP/CSV, résumé PDF/DOCX/TXT/MD, or portfolio JSON.");
  }

  return parseResumeText(text.slice(0, 50_000), current);
}
