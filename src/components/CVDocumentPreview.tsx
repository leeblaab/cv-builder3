import React from "react";
import { CVData, CVTemplateId, TemplateStyle } from "../types";

interface CVDocumentPreviewProps {
  cvData: CVData;
  style: TemplateStyle;
  template: CVTemplateId;
}

const themeColors: Record<TemplateStyle, { accent: string; text: string; muted: string; rule: string }> = {
  classic: { accent: "#2d3748", text: "#23272f", muted: "#646c78", rule: "#cdd2d8" },
  modern: { accent: "#057862", text: "#232a31", muted: "#5b6773", rule: "#dae2e5" },
  tech: { accent: "#0f6953", text: "#232a31", muted: "#5a696f", rule: "#cddad6" },
  creative: { accent: "#b44b32", text: "#302a28", muted: "#6e605b", rule: "#e6d6cf" },
};

const clean = (value?: string | null) => (value ?? "").trim();

export default function CVDocumentPreview({ cvData, style, template }: CVDocumentPreviewProps) {
  const { personalInfo, experience, education, projects, skills, languages, certifications } = cvData;
  const colors = themeColors[style] ?? themeColors.modern;
  const executive = template === "executive";
  const sectionClass = "text-[11px] font-bold uppercase tracking-[0.12em] pb-2 mb-3";
  const bodyText = "text-[11px] leading-[1.55]";
  const metaText = "text-[10px] leading-[1.45]";
  const sectionStyle = { color: colors.accent, borderBottom: `1px solid ${colors.rule}` };
  const contactItems = [personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.website].map(clean).filter(Boolean);

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="mb-6 break-inside-avoid">
      <h2 className={sectionClass} style={sectionStyle}>{title}</h2>
      {children}
    </section>
  );

  const EntryTitle = ({ title, dates }: { title: string; dates?: string }) => (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-1">
      <h3 dir="auto" className="text-[12px] font-bold" style={{ color: colors.text }}>{title}</h3>
      {dates && <span dir="auto" className={metaText + " shrink-0"} style={{ color: colors.muted }}>{dates}</span>}
    </div>
  );

  const BulletLines = ({ value }: { value: string }) => {
    const lines = value.split("\n").map(line => line.replace(/^\s*[*•-]\s*/, "").trim()).filter(Boolean);
    if (!lines.length) return null;
    return <ul className="list-disc pl-4 space-y-1 mt-1">{lines.map((line, index) => <li dir="auto" key={index}>{line}</li>)}</ul>;
  };

  return (
    <article id="printable-cv-stage" className="mx-auto w-full max-w-[794px] min-h-[1123px] bg-white px-8 py-10 md:px-12 md:py-12 shadow-sm border border-gray-200" style={{ color: colors.text, fontFamily: "Arial, Helvetica, sans-serif" }}>
      {executive ? (
        <header className="mx-[-2rem] md:mx-[-3rem] mt-[-2.5rem] md:mt-[-3rem] mb-8 px-8 md:px-12 py-8 text-center" style={{ backgroundColor: colors.accent, color: "#ffffff" }}>
          <h1 dir="auto" className="text-[27px] leading-tight font-bold break-words">{personalInfo.fullName || "Your Name"}</h1>
          {contactItems.length > 0 && <p dir="auto" className="mt-3 text-[10px] leading-relaxed text-white/90">{contactItems.join("  |  ")}</p>}
        </header>
      ) : (
        <header className="mb-7">
          <h1 dir="auto" className="text-[27px] leading-tight font-bold break-words" style={{ color: colors.text }}>{personalInfo.fullName || "Your Name"}</h1>
          {contactItems.length > 0 && <p dir="auto" className={metaText + " mt-2"} style={{ color: colors.muted }}>{contactItems.join("  |  ")}</p>}
          <div className="mt-4" style={{ borderBottom: `1px solid ${colors.rule}` }} />
        </header>
      )}

      {clean(personalInfo.summary) && <p dir="auto" className={bodyText + " mb-5 text-justify"} style={{ color: colors.text }}>{personalInfo.summary}</p>}

      {experience.length > 0 && <Section title="Professional Experience">
        <div className="space-y-4">
          {experience.map((item, index) => {
            const dates = [clean(item.startDate), clean(item.current ? "Present" : item.endDate)].filter(Boolean).join(" – ");
            return <div key={item.id || index} className="break-inside-avoid">
              <EntryTitle title={item.position || item.company || "Experience"} dates={dates} />
              <p dir="auto" className={metaText + " mb-1"} style={{ color: colors.muted }}>{[item.company, item.location].filter(Boolean).join("  |  ")}</p>
              <div dir="auto" className={bodyText}><BulletLines value={item.description || ""} /></div>
            </div>;
          })}
        </div>
      </Section>}

      {education.length > 0 && <Section title="Education">
        <div className="space-y-3">
          {education.map((item, index) => {
            const title = [item.degree, item.fieldOfStudy].filter(Boolean).join(" — ") || item.institution || "Education";
            const dates = [clean(item.startDate), clean(item.current ? "Present" : item.endDate)].filter(Boolean).join(" – ");
            return <div key={item.id || index} className="break-inside-avoid">
              <EntryTitle title={title} dates={dates} />
              <p dir="auto" className={metaText} style={{ color: colors.muted }}>{[item.institution, item.location].filter(Boolean).join("  |  ")}</p>
              {clean(item.description) && <p dir="auto" className={bodyText + " mt-1"}>{item.description}</p>}
            </div>;
          })}
        </div>
      </Section>}

      {skills.some(group => group.skills?.length) && <Section title="Skills">
        <div className="space-y-2">
          {skills.filter(group => group.skills?.length).map((group, index) => <div key={group.id || index}>
            <h3 dir="auto" className="text-[11px] font-bold mb-1">{group.name}</h3>
            <p dir="auto" className={bodyText}>{group.skills.join("  •  ")}</p>
          </div>)}
        </div>
      </Section>}

      {projects.length > 0 && <Section title="Projects">
        <div className="space-y-3">
          {projects.map((item, index) => <div key={item.id || index} className="break-inside-avoid">
            <EntryTitle title={item.name || "Project"} />
            {clean(item.description) && <p dir="auto" className={bodyText}>{item.description}</p>}
            {item.technologies?.length > 0 && <p dir="auto" className={metaText + " mt-1"} style={{ color: colors.muted }}>Technologies: {item.technologies.join(", ")}</p>}
            {clean(item.link) && <p className={metaText + " mt-1"} style={{ color: colors.muted }}>{item.link}</p>}
          </div>)}
        </div>
      </Section>}

      {certifications.length > 0 && <Section title="Certifications">
        <ul className="list-disc pl-4 space-y-1">{certifications.map((item, index) => <li dir="auto" key={index} className={bodyText}>{item}</li>)}</ul>
      </Section>}

      {languages.length > 0 && <Section title="Languages">
        <p dir="auto" className={bodyText}>{languages.join("  •  ")}</p>
      </Section>}
    </article>
  );
}
