import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
(globalThis as any).DOMMatrix = class DOMMatrix {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
};
const { PDFParse } = require("pdf-parse");
import { initialCV } from "../initialCV";
import { buildCVPdf, sanitizePdfFilename } from "./cvPdf";

test("buildCVPdf creates selectable-text A4 PDFs for both layouts", async () => {
  const pdf = await buildCVPdf(initialCV, "modern", "ats-professional");
  const compactCV = { ...initialCV, experience: [], education: [], projects: [], skills: [], languages: [], certifications: [], personalInfo: { ...initialCV.personalInfo, summary: "Experienced professional focused on measurable business and operational outcomes." } };
  const executivePdf = await buildCVPdf(compactCV, "modern", "executive");
  const output = pdf.output("arraybuffer");
  const executiveOutput = executivePdf.output("arraybuffer");
  const source = new TextDecoder().decode(output);

  assert.ok(output.byteLength > 1000, "PDF output should contain document content");
  assert.ok(source.startsWith("%PDF-"), "output should have a PDF signature");
  assert.ok(source.includes("/Type /Page"), "output should contain at least one page");
  assert.ok(source.includes("/Type /Font"), "output should use PDF font resources");
  assert.ok(executiveOutput.byteLength > 1000, "Executive layout should produce a populated PDF");
  assert.equal(executivePdf.getNumberOfPages(), 1, "compact sample CV should fit on one Executive page");
});

test("Arabic CV content embeds Noto Sans Arabic and uses a Unicode PDF font", async () => {
  const arabicCV = {
    ...initialCV,
    personalInfo: {
      ...initialCV.personalInfo,
      fullName: "ياسر عوضين",
      location: "أبوظبي، الإمارات العربية المتحدة",
      summary: "مهندس ميكانيكي بخبرة في إنتاج مصانع الصلب وتطوير العمليات والتدريب الصناعي.",
    },
    experience: [{
      ...initialCV.experience[0],
      company: "شركة صناعات الصلب",
      position: "مدير إنتاج",
      description: "قيادة عمليات الدرفلة وتحسين الإنتاجية والجودة والسلامة وتطوير مهارات فرق التشغيل.",
    }],
    languages: ["العربية - اللغة الأم", "الإنجليزية - متقدم"],
  };
  const pdf = await buildCVPdf(arabicCV, "modern", "ats-professional");
  const source = new TextDecoder("latin1").decode(pdf.output("arraybuffer"));

  assert.ok(source.includes("NotoSansArabic"), "Arabic export should register the embedded Noto font");
  assert.ok(source.includes("/FontFile2"), "Arabic export should embed the TrueType font program");
  assert.ok(source.includes("/ToUnicode"), "Arabic export should include a Unicode character map");
  assert.ok(source.includes("/Identity-H"), "Arabic export should use a Unicode CID encoding");
  const parser = new PDFParse({ data: Buffer.from(pdf.output("arraybuffer")) });
  try {
    const extracted = await parser.getText();
    const normalizedText = extracted.text.normalize("NFKC");
    assert.ok(normalizedText.includes("نيضوع") && normalizedText.includes("رساي"), `Arabic name glyphs should remain Unicode-mapped. Extracted: ${JSON.stringify(normalizedText)}`);
    assert.ok(normalizedText.includes("جاتنإ") && normalizedText.includes("ريدم"), `Arabic job-title glyphs should remain Unicode-mapped. Extracted: ${JSON.stringify(normalizedText)}`);
    assert.ok(normalizedText.includes("moc.elpmaxe@arevir.xela"), "RTL contact text should retain the email glyphs in the PDF Unicode map");
    assert.ok(normalizedText.includes("ved.arevirxela//:sptth"), "RTL contact text should retain the URL glyphs in the PDF Unicode map");
    const rendered = await parser.getScreenshot({ scale: 1 });
    assert.ok(rendered.pages.length >= 1, "PDF renderer should produce a page image");
    const png = rendered.pages[0].data as Uint8Array;
    assert.ok(png instanceof Uint8Array, "rendered page should expose PNG bytes");
    assert.deepEqual(Array.from(png.slice(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10], "rendered page should have a valid PNG signature");
  } finally {
    await parser.destroy();
  }
  assert.ok(pdf.getNumberOfPages() >= 1);
});

test("long paragraphs paginate instead of overflowing beyond the page boundary", async () => {
  const longCV = {
    ...initialCV,
    experience: [{
      ...initialCV.experience[0],
      description: Array.from({ length: 100 }, (_, index) =>
        `Delivered measurable operational improvement through process optimization, workforce development and cross-functional execution, milestone ${index + 1}.`
      ).join("\n"),
    }],
  };
  const pdf = await buildCVPdf(longCV, "classic", "ats-professional");
  assert.ok(pdf.getNumberOfPages() > 2, "very long entries should flow across multiple A4 pages");
});

test("buildCVPdf paginates long CV content across multiple A4 pages", async () => {
  const longCV = {
    ...initialCV,
    experience: Array.from({ length: 18 }, (_, index) => ({
      id: `role-${index}`,
      company: `Industrial Company ${index + 1}`,
      position: "Production and Process Engineering Manager",
      location: "Abu Dhabi, UAE",
      startDate: "2020",
      endDate: "Present",
      current: true,
      description: Array.from({ length: 8 }, (_, line) =>
        `Delivered measurable operational improvement through process optimization, workforce development and cross-functional execution ${line + 1}.`
      ).join("\n"),
    })),
  };

  const atsPdf = await buildCVPdf(longCV, "classic", "ats-professional");
  const executivePdf = await buildCVPdf(longCV, "classic", "executive");
  assert.ok(atsPdf.getNumberOfPages() > 1, "long ATS CVs should flow onto additional pages");
  assert.ok(executivePdf.getNumberOfPages() > 1, "long Executive CVs should flow onto additional pages");
});

test("sanitizePdfFilename preserves Unicode names and removes unsafe filename characters", () => {
  assert.equal(sanitizePdfFilename("Yasser Awadein", "_Tailored_CV"), "Yasser_Awadein_Tailored_CV.pdf");
  assert.equal(sanitizePdfFilename("ياسر عوضين", "_CV"), "ياسر_عوضين_CV.pdf");
  assert.equal(sanitizePdfFilename("  ", "_CV"), "Resume_CV.pdf");
});
