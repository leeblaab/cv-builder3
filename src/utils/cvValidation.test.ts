import assert from "node:assert/strict";
import test from "node:test";
import { parseCVData, parseTailoredCVResult } from "./cvValidation";

const validCV = {
  personalInfo: {
    fullName: "Alex Candidate",
    email: "alex@example.com",
    phone: "",
    location: "",
    website: "",
    summary: "Experienced professional.",
  },
  experience: [
    {
      company: "Example Ltd",
      position: "Engineer",
      startDate: "2020",
      endDate: "Present",
      current: true,
      description: "Led process improvements.",
    },
  ],
};

test("parseCVData normalizes optional sections and assigns missing entry IDs", () => {
  const parsed = parseCVData(validCV);

  assert.equal(parsed.personalInfo.fullName, "Alex Candidate");
  assert.equal(parsed.experience.length, 1);
  assert.ok(parsed.experience[0].id.length > 0);
  assert.deepEqual(parsed.education, []);
  assert.deepEqual(parsed.projects, []);
  assert.deepEqual(parsed.skills, []);
  assert.deepEqual(parsed.languages, []);
  assert.deepEqual(parsed.certifications, []);
});

test("parseCVData rejects missing personal information", () => {
  assert.throws(
    () => parseCVData({ experience: [] }),
    /personal information is missing/
  );
});

test("parseCVData rejects malformed section collections", () => {
  assert.throws(
    () => parseCVData({ ...validCV, experience: "not-an-array" }),
    /incorrect format/
  );
});

test("parseCVData rejects malformed entries instead of silently dropping them", () => {
  assert.throws(
    () => parseCVData({ ...validCV, experience: [null] }),
    /Invalid work experience entry/
  );
});

test("parseCVData rejects non-text values in text collections", () => {
  assert.throws(
    () => parseCVData({ ...validCV, languages: ["English", 42] }),
    /languages must be a list of text values/
  );
});

test("parseTailoredCVResult validates the analysis and nested CV", () => {
  const parsed = parseTailoredCVResult({
    tailoredCV: validCV,
    analysis: {
      matchScore: 72,
      keywordsMatched: ["process improvement"],
      keywordsMissing: [],
      summaryOfChanges: "Clarified relevant experience.",
      interviewTips: ["Prepare a specific example."],
    },
  });

  assert.equal(parsed.analysis.matchScore, 72);
  assert.equal(parsed.tailoredCV.personalInfo.fullName, "Alex Candidate");
});

test("parseTailoredCVResult rejects invalid alignment scores", () => {
  assert.throws(
    () =>
      parseTailoredCVResult({
        tailoredCV: validCV,
        analysis: {
          matchScore: 140,
          keywordsMatched: [],
          keywordsMissing: [],
          summaryOfChanges: "",
          interviewTips: [],
        },
      }),
    /invalid job-description alignment score/
  );
});
