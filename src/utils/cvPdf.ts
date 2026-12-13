import { jsPDF } from "jspdf";
import { CVData, CVTemplateId, TemplateStyle } from "../types";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 18;
const TOP = 18;
const BOTTOM = 18;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

type Palette = {
  accent: [number, number, number];
  muted: [number, number, number];
  text: [number, number, number];
  rule: [number, number, number];
};

const PALETTES: Record<TemplateStyle, Palette> = {
  classic: { accent: [45, 55, 72], muted: [100, 108, 120], text: [35, 39, 47], rule: [205, 210, 216] },
  modern: { accent: [5, 120, 98], muted: [91, 103, 115], text: [35, 42, 49], rule: [218, 226, 229] },
  tech: { accent: [15, 105, 83], muted: [90, 105, 111], text: [35, 42, 49], rule: [205, 218, 214] },
  creative: { accent: [180, 75, 50], muted: [110, 96, 91], text: [48, 42, 40], rule: [230, 214, 207] },
};

function cleanText(value: string | undefined | null): string {
  return (value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}

export function sanitizePdfFilename(name: string, suffix = "_CV"): string {
  const safe = cleanText(name).normalize("NFKD").replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "");
  return `${safe || "Resume"}${suffix}.pdf`;
}

/**
 * Creates a selectable-text A4 CV PDF. Layout is intentionally single-column:
 * this is the most robust baseline for ATS parsing and predictable pagination.
 */
export function buildCVPdf(data: CVData, style: TemplateStyle = "modern", template: CVTemplateId = "ats-professional"): jsPDF {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const palette = PALETTES[style] ?? PALETTES.modern;
  let y = TOP;
  let page = 1;

  const addPage = () => {
    pdf.addPage("a4", "portrait");
    page += 1;
    y = TOP;
  };

  const ensureSpace = (height: number) => {
    if (y + height > PAGE_HEIGHT - BOTTOM) addPage();
  };

  const wrapped = (value: string, fontSize: number, maxWidth = CONTENT_WIDTH) => {
    pdf.setFontSize(fontSize);
    return pdf.splitTextToSize(cleanText(value), maxWidth) as string[];
  };

  const writeParagraph = (value: string, options: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gap?: number } = {}) => {
    const text = cleanText(value);
    if (!text) return;
    const size = options.size ?? (template === "executive" ? 9.8 : 9.5);
    const indent = options.indent ?? 0;
    const lines = wrapped(text, size, CONTENT_WIDTH - indent);
    const lineHeight = size * 0.42;
    ensureSpace(lines.length * lineHeight + (options.gap ?? 1));
    pdf.setFont("helvetica", options.bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...(options.color ?? palette.text));
    pdf.text(lines, MARGIN_X + indent, y, { lineHeightFactor: 1.25 });
    y += lines.length * lineHeight + (options.gap ?? 1);
  };

  const sectionHeading = (heading: string) => {
    ensureSpace(template === "executive" ? 15 : 13);
    y += template === "executive" ? 4 : 3;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(template === "executive" ? 11 : 10);
    pdf.setTextColor(...palette.accent);
    pdf.text(heading.toUpperCase(), MARGIN_X, y);
    y += template === "executive" ? 2.5 : 2;
    pdf.setDrawColor(...palette.rule);
    pdf.setLineWidth(template === "executive" ? 0.45 : 0.25);
    pdf.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y);
    y += template === "executive" ? 5.5 : 5;
  };

  const entryHeading = (left: string, right = "") => {
    const rightWidth = right ? pdf.getTextWidth(right) : 0;
    const maxLeft = CONTENT_WIDTH - (right ? rightWidth + 5 : 0);
    const lines = wrapped(left, 9.5, maxLeft);
    ensureSpace(Math.max(5, lines.length * 4.2) + 1);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(template === "executive" ? 10 : 9.5);
    pdf.setTextColor(...palette.text);
    pdf.text(lines, MARGIN_X, y);
    if (right) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...palette.muted);
      pdf.text(right, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
    }
    y += Math.max(template === "executive" ? 4.5 : 4.2, lines.length * (template === "executive" ? 4.5 : 4.2));
  };

  const entryMeta = (value: string) => {
    if (!cleanText(value)) return;
    writeParagraph(value, { size: 8.5, color: palette.muted, gap: 0.8 });
  };

  // ATS uses a conventional left-aligned masthead; Executive uses a centered accent masthead.
  const name = cleanText(data.personalInfo?.fullName) || "Your Name";
  const contacts = [
    data.personalInfo?.email,
    data.personalInfo?.phone,
    data.personalInfo?.location,
    data.personalInfo?.website,
  ].map(cleanText).filter(Boolean);

  if (template === "executive") {
    pdf.setFillColor(...palette.accent);
    pdf.rect(0, 0, PAGE_WIDTH, 42, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(23);
    pdf.setTextColor(255, 255, 255);
    const nameLines = wrapped(name, 23, CONTENT_WIDTH);
    pdf.text(nameLines, PAGE_WIDTH / 2, 17, { align: "center" });
    if (contacts.length) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(245, 248, 248);
      const contactLines = pdf.splitTextToSize(contacts.join("  |  "), CONTENT_WIDTH);
      pdf.text(contactLines, PAGE_WIDTH / 2, 27, { align: "center", lineHeightFactor: 1.25 });
    }
    y = 51;
  } else {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(22);
    pdf.setTextColor(...palette.text);
    const nameLines = wrapped(name, 22, CONTENT_WIDTH);
    pdf.text(nameLines, MARGIN_X, y + 7);
    y += nameLines.length * 9 + 1;
    if (contacts.length) {
      writeParagraph(contacts.join("  |  "), { size: 8.5, color: palette.muted, gap: 2 });
    }
  }

  if (cleanText(data.personalInfo?.summary)) {
    writeParagraph(data.personalInfo.summary, { size: 9.5, gap: 2 });
  }

  if (data.experience?.length) {
    sectionHeading("Professional Experience");
    data.experience.forEach((item) => {
      const dates = [cleanText(item.startDate), cleanText(item.current ? "Present" : item.endDate)].filter(Boolean).join(" – ");
      entryHeading(item.position || item.company || "Experience", dates);
      entryMeta([item.company, item.location].filter(Boolean).join("  |  "));
      cleanText(item.description).split("\n").map(line => line.replace(/^\s*[*•-]\s*/, "").trim()).filter(Boolean)
        .forEach(line => writeParagraph(`• ${line}`, { size: 8.8, indent: 2.5, gap: 0.6 }));
      y += 2;
    });
  }

  if (data.education?.length) {
    sectionHeading("Education");
    data.education.forEach((item) => {
      const title = [item.degree, item.fieldOfStudy].filter(Boolean).join(" — ") || item.institution;
      const dates = [item.startDate, item.current ? "Present" : item.endDate].filter(Boolean).join(" – ");
      entryHeading(title || "Education", dates);
      entryMeta([item.institution, item.location].filter(Boolean).join("  |  "));
      if (item.description) writeParagraph(item.description, { size: 8.8, gap: 1 });
      y += 1.5;
    });
  }

  if (data.skills?.some(group => group.skills?.length)) {
    sectionHeading("Skills");
    data.skills.filter(group => group.skills?.length).forEach(group => {
      writeParagraph(group.name, { size: 9, bold: true, gap: 0.5 });
      writeParagraph(group.skills.join("  •  "), { size: 8.8, gap: 2 });
    });
  }

  if (data.projects?.length) {
    sectionHeading("Projects");
    data.projects.forEach((item) => {
      entryHeading(item.name || "Project");
      if (item.description) writeParagraph(item.description, { size: 8.8, gap: 0.6 });
      if (item.technologies?.length) entryMeta(`Technologies: ${item.technologies.join(", ")}`);
      if (item.link) entryMeta(item.link);
      y += 1.5;
    });
  }

  if (data.certifications?.length) {
    sectionHeading("Certifications");
    data.certifications.forEach(item => writeParagraph(`• ${item}`, { size: 8.8, indent: 2.5, gap: 0.8 }));
  }

  if (data.languages?.length) {
    sectionHeading("Languages");
    writeParagraph(data.languages.join("  •  "), { size: 8.8, gap: 1 });
  }

  // Page numbers are added after pagination so every page has a consistent footer.
  for (let index = 1; index <= page; index += 1) {
    pdf.setPage(index);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...palette.muted);
    pdf.text(`${index} / ${page}`, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 8, { align: "right" });
  }

  return pdf;
}
