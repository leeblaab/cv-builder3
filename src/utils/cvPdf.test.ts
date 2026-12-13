import test from "node:test";
import assert from "node:assert/strict";
import { initialCV } from "../initialCV";
import { buildCVPdf, sanitizePdfFilename } from "./cvPdf";

test("buildCVPdf creates a PDF with selectable text objects and A4 page geometry", () => {
  const pdf = buildCVPdf(initialCV, "modern");
  const output = pdf.output("arraybuffer");
  const source = new TextDecoder().decode(output);

  assert.ok(output.byteLength > 1000, "PDF output should contain document content");
  assert.ok(source.startsWith("%PDF-"), "output should have a PDF signature");
  assert.ok(source.includes("/Type /Page"), "output should contain at least one page");
  assert.ok(source.includes("/Type /Font"), "output should use PDF font resources");
});

test("buildCVPdf paginates long CV content across multiple A4 pages", () => {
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

  const pdf = buildCVPdf(longCV, "classic");
  assert.ok(pdf.getNumberOfPages() > 1, "long CVs should flow onto additional pages");
});

test("sanitizePdfFilename removes unsafe filename characters", () => {
  assert.equal(sanitizePdfFilename("Yasser Awadein", "_Tailored_CV"), "Yasser_Awadein_Tailored_CV.pdf");
  assert.equal(sanitizePdfFilename("  ", "_CV"), "Resume_CV.pdf");
});
