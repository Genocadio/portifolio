import { getPortfolioData } from "@/app/data";
import { PrintButton } from "@/components/cv/print-button";
import { isHttpUrl } from "@/components/desktop/icons";

export const dynamic = "force-dynamic";

const neu = "shadow-[8px_8px_16px_#c5cbd6,-8px_-8px_16px_#ffffff]";
const neuSm = "shadow-[4px_4px_8px_#c5cbd6,-4px_-4px_8px_#ffffff]";
const neuInset = "shadow-[inset_4px_4px_8px_#c5cbd6,inset_-4px_-4px_8px_#ffffff]";

export default async function CvPage() {
  const data = await getPortfolioData();
  const { profile, skills, experience, projects } = data;
  const allProjects = [...projects.featured, ...projects.additional];
  const contactMethods = [
    { label: "Email", value: profile.contact.email },
    { label: "Phone", value: profile.contact.phone },
    { label: "Location", value: profile.contact.location },
    ...(profile.contactMethods ?? []).map((m) => ({ label: m.label, value: m.value })),
  ].filter((m) => m.label.trim() && m.value.trim());

  return (
    <main className="min-h-screen bg-[#e8ecf3] text-zinc-800 print:bg-white print:text-black">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          main, .neu-card, .neu-flat { background: #fff !important; box-shadow: none !important; }
          a { text-decoration: none; color: inherit; }
          section { break-inside: avoid; }
        }
      `}</style>
      <div className="mx-auto max-w-3xl px-5 py-10 print:px-0 print:py-0">
        <header className={`neu-card rounded-3xl bg-[#e8ecf3] p-6 ${neu}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-900 print:text-black">
                {profile.name}
              </h1>
              <p className="mt-1 text-lg text-zinc-600">{profile.title}</p>
              <p className="mt-1 text-sm text-zinc-500">{profile.location}</p>
            </div>
            <div className="no-print">
              <PrintButton />
            </div>
          </div>
          {profile.facts.availability && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm text-emerald-700 shadow-[inset_2px_2px_5px_#c5cbd6,inset_-2px_-2px_5px_#ffffff]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {profile.facts.availability}
            </p>
          )}
          <nav className="no-print mt-4 flex flex-wrap gap-2 text-xs">
            {["summary", "experience", "education", "skills", "projects", "contact"].map((id) => (
              <a
                className={`rounded-full px-3 py-1.5 text-zinc-600 transition-shadow hover:text-zinc-900 ${neuSm}`}
                href={`#${id}`}
                key={id}
              >
                {id.charAt(0).toUpperCase() + id.slice(1)}
              </a>
            ))}
          </nav>
        </header>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="summary">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Summary</h2>
          <p className="mt-2 leading-7 text-zinc-700">{profile.about || profile.description}</p>
          {profile.socialLinks.filter((l) => l.platform.trim() && isHttpUrl(l.url)).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {profile.socialLinks
                .filter((l) => l.platform.trim() && isHttpUrl(l.url))
                .map((l) => (
                  <a
                    className={`rounded-full px-3 py-1.5 text-blue-600 hover:text-blue-700 ${neuSm}`}
                    href={l.url}
                    key={l.platform}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {l.platform}
                  </a>
                ))}
            </div>
          )}
        </section>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="experience">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Experience</h2>
          <div className="mt-4 space-y-4">
            {experience.work.map((item, i) => (
              <article className={`rounded-2xl bg-[#e8ecf3] p-4 ${neuInset}`} key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-zinc-900">{item.role}</h3>
                  <span className="text-xs text-zinc-500">{item.period}</span>
                </div>
                {item.company && <p className="text-sm text-zinc-600">{item.company}</p>}
                {item.description && <p className="mt-1 text-sm leading-6 text-zinc-700">{item.description}</p>}
              </article>
            ))}
            {experience.work.length === 0 && <p className="text-sm text-zinc-500">No work experience yet.</p>}
          </div>
        </section>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="education">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Education</h2>
          <div className="mt-4 space-y-4">
            {experience.education.map((item, i) => (
              <article className={`rounded-2xl bg-[#e8ecf3] p-4 ${neuInset}`} key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-zinc-900">{item.degree}</h3>
                  <span className="text-xs text-zinc-500">{item.period}</span>
                </div>
                {item.institution && <p className="text-sm text-zinc-600">{item.institution}</p>}
                {item.description && <p className="mt-1 text-sm leading-6 text-zinc-700">{item.description}</p>}
              </article>
            ))}
            {experience.education.length === 0 && <p className="text-sm text-zinc-500">No education yet.</p>}
          </div>
        </section>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="skills">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Skills</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {skills.categories
              .filter((c) => c.title.trim() && c.skills.length > 0)
              .map((category, i) => (
                <div key={i}>
                  <h3 className="text-sm font-semibold text-zinc-900">{category.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {category.skills.map((skill, j) => (
                      <span className={`rounded-full bg-[#e8ecf3] px-2.5 py-1 text-xs ${neuSm}`} key={j}>
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="projects">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Projects</h2>
          <div className="mt-4 space-y-4">
            {allProjects.map((project, i) => (
              <article className={`rounded-2xl bg-[#e8ecf3] p-4 ${neuInset}`} key={i}>
                <h3 className="font-semibold text-zinc-900">{project.title}</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-700">
                  {project.longDescription || project.description}
                </p>
                {project.skills.length > 0 && (
                  <p className="mt-2 text-xs text-zinc-500">{project.skills.join(" · ")}</p>
                )}
              </article>
            ))}
            {allProjects.length === 0 && <p className="text-sm text-zinc-500">No projects yet.</p>}
          </div>
        </section>

        <section className={`neu-card mt-7 rounded-3xl bg-[#e8ecf3] p-6 ${neu}`} id="contact">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Contact</h2>
          <div className="mt-3 space-y-1.5 text-sm text-zinc-700">
            {contactMethods.map((m, i) => (
              <p key={i}>
                <span className="font-medium text-zinc-900">{m.label}:</span> {m.value}
              </p>
            ))}
          </div>
        </section>

        <footer className="no-print mt-8 px-2 pb-4 text-xs text-zinc-500">
          Generated from portfolio data. Use Save as PDF to download.
        </footer>
      </div>
    </main>
  );
}
