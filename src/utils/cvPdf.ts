import { jsPDF } from "jspdf";
import { CVData, CVTemplateId, TemplateStyle } from "../types";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 18;
const TOP = 18;
const BOTTOM = 18;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

type Palette = {
  accent: [number, number, number];
  muted: [number, number, number];
  text: [number, number, number];
  rule: [number, number, number];
};

type ParagraphOptions = {
  size?: number;
  bold?: boolean;
  color?: [number, number, number];
  indent?: number;
  gap?: number;
  maxWidth?: number;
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

function containsArabic(value: string): boolean {
  return ARABIC_SCRIPT.test(value);
}

function cvContainsArabic(data: CVData): boolean {
  return containsArabic(JSON.stringify(data));
}

export function sanitizePdfFilename(name: string, suffix = "_CV"): string {
  const safe = cleanText(name).normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
  return `${safe || "Resume"}${suffix}.pdf`;
}

/**
 * Creates a selectable-text A4 CV PDF. Noto Sans Arabic is loaded on demand
 * when Arabic-script content is present; Latin-only exports keep the smaller
 * built-in Helvetica font. jsPDF's Arabic parser and BiDi support handle
 * contextual shaping and RTL paragraph direction.
 */
export async function buildCVPdf(
  data: CVData,
  style: TemplateStyle = "modern",
  template: CVTemplateId = "ats-professional"
): Promise<jsPDF> {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const palette = PALETTES[style] ?? PALETTES.modern;
  const hasArabic = cvContainsArabic(data);
  let fontFamily = "helvetica";

  if (hasArabic) {
    const { default: notoSansArabicBase64 } = await import("../assets/notoSansArabicBase64");
    pdf.addFileToVFS("NotoSansArabic.ttf", notoSansArabicBase64);
    pdf.addFont("NotoSansArabic.ttf", "NotoSansArabic", "normal");
    // Register the same embedded face for bold requests. The variable font's
    // default instance is used consistently; no synthetic missing-font fallback.
    pdf.addFont("NotoSansArabic.ttf", "NotoSansArabic", "bold");
    fontFamily = "NotoSansArabic";
    pdf.setLanguage("ar");
  }

  let y = template === "executive" ? 51 : TOP;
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
    pdf.setFont(fontFamily, "normal");
    pdf.setFontSize(fontSize);
    return pdf.splitTextToSize(cleanText(value), maxWidth) as string[];
  };

  const writeParagraph = (value: string, options: ParagraphOptions = {}) => {
    const text = cleanText(value);
    if (!text) return;
    const size = options.size ?? (template === "executive" ? 9.8 : 9.5);
    const indent = options.indent ?? 0;
    const lines = wrapped(text, size, options.maxWidth ?? CONTENT_WIDTH - indent);
    const lineHeight = size * 0.42;
    const gap = options.gap ?? 1;
    const rtl = containsArabic(text);
    let lineIndex = 0;

    while (lineIndex < lines.length) {
      let availableLines = Math.floor((PAGE_HEIGHT - BOTTOM - y - gap) / lineHeight);
      if (availableLines < 1) {
        addPage();
        availableLines = Math.floor((PAGE_HEIGHT - BOTTOM - y - gap) / lineHeight);
      }
      const chunk = lines.slice(lineIndex, lineIndex + Math.max(1, availableLines));
      pdf.setFont(fontFamily, options.bold ? "bold" : "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(...(options.color ?? palette.text));
      const x = rtl ? PAGE_WIDTH - MARGIN_X : MARGIN_X + indent;
      pdf.text(chunk, x, y, {
        align: rtl ? "right" : "left",
        lineHeightFactor: 1.25,
        isInputVisual: false,
        isInputRtl: rtl,
        isOutputVisual: rtl,
        isOutputRtl: rtl,
      });
      y += chunk.length * lineHeight;
      lineIndex += chunk.length;
      if (lineIndex < lines.length) addPage();
    }
    y += gap;
  };

  const sectionHeading = (heading: string) => {
    ensureSpace(template === "executive" ? 15 : 13);
    y += template === "executive" ? 4 : 3;
    pdf.setFont(fontFamily, "bold");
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
    if (containsArabic(left)) {
      writeParagraph(left, { size: template === "executive" ? 10 : 9.5, bold: true, gap: 0.5 });
      if (right) writeParagraph(right, { size: 8, color: palette.muted, gap: 1 });
      return;
    }
    const rightWidth = right ? (pdf.setFont(fontFamily, "normal"), pdf.setFontSize(8), pdf.getTextWidth(right)) : 0;
    const maxLeft = CONTENT_WIDTH - (right ? rightWidth + 5 : 0);
    const lines = wrapped(left, 9.5, maxLeft);
    ensureSpace(Math.max(5, lines.length * 4.2) + 1);
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(template === "executive" ? 10 : 9.5);
    pdf.setTextColor(...palette.text);
    pdf.text(lines, MARGIN_X, y);
    if (right) {
      pdf.setFont(fontFamily, "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...palette.muted);
      pdf.text(right, PAGE_WIDTH - MARGIN_X, y, { align: "right" });
    }
    y += Math.max(template === "executive" ? 4.5 : 4.2, lines.length * (template === "executive" ? 4.5 : 4.2));
  };

  const entryMeta = (value: string) => {
    if (cleanText(value)) writeParagraph(value, { size: 8.5, color: palette.muted, gap: 0.8 });
  };

  const name = cleanText(data.personalInfo?.fullName) || "Your Name";
  const contacts = [
    data.personalInfo?.email,
    data.personalInfo?.phone,
    data.personalInfo?.location,
    data.personalInfo?.website,
  ].map(cleanText).filter(Boolean);

  if (template === "executive") {
    const nameLines = wrapped(name, 23, CONTENT_WIDTH);
    const contactText = contacts.join("  |  ");
    const contactLines = contactText ? pdf.splitTextToSize(contactText, CONTENT_WIDTH) as string[] : [];
    const headerHeight = Math.max(42, 17 + nameLines.length * 9 + (contactLines.length ? 4 + contactLines.length * 4 : 0) + 5);
    pdf.setFillColor(...palette.accent);
    pdf.rect(0, 0, PAGE_WIDTH, headerHeight, "F");
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(23);
    pdf.setTextColor(255, 255, 255);
    const nameRtl = containsArabic(name);
    pdf.text(nameLines, PAGE_WIDTH / 2, 17, {
      align: "center", isInputVisual: false, isInputRtl: nameRtl, isOutputVisual: nameRtl, isOutputRtl: nameRtl,
    });
    if (contactLines.length) {
      pdf.setFont(fontFamily, "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(245, 248, 248);
      const contactsRtl = containsArabic(contactText);
      pdf.text(contactLines, PAGE_WIDTH / 2, 17 + nameLines.length * 9 + 4, {
        align: "center", lineHeightFactor: 1.25,
        isInputVisual: false, isInputRtl: contactsRtl, isOutputVisual: contactsRtl, isOutputRtl: contactsRtl,
      });
    }
    y = headerHeight + 9;
  } else {
    const nameLines = wrapped(name, 22, CONTENT_WIDTH);
    pdf.setFont(fontFamily, "bold");
    pdf.setFontSize(22);
    pdf.setTextColor(...palette.text);
    const nameRtl = containsArabic(name);
    pdf.text(nameLines, nameRtl ? PAGE_WIDTH - MARGIN_X : MARGIN_X, y + 7, {
      align: nameRtl ? "right" : "left",
      isInputVisual: false, isInputRtl: nameRtl, isOutputVisual: nameRtl, isOutputRtl: nameRtl,
    });
    y += nameLines.length * 9 + 1;
    if (contacts.length) {
      writeParagraph(contacts.join("  |  "), { size: 8.5, color: palette.muted, gap: 2 });
    }
  }

  if (cleanText(data.personalInfo?.summary)) writeParagraph(data.personalInfo.summary, { size: 9.5, gap: 2 });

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

  for (let index = 1; index <= page; index += 1) {
    pdf.setPage(index);
    pdf.setFont(fontFamily, "normal");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...palette.muted);
    pdf.text(`${index} / ${page}`, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 8, { align: "right" });
  }

  return pdf;
}
