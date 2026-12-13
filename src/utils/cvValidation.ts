import { CVData, Education, Experience, Project, SkillCategory, TailoredCVResult } from "../types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown, fieldName: string): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Invalid CV data: ${fieldName} must be a list of text values.`);
  }
  return value;
}

function createEntryId(prefix: string, index: number): string {
  const randomId =
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${index.toString(36)}`;

  return `${prefix}-${randomId}`;
}

/**
 * Validates and normalizes untrusted CV data received from file imports or APIs.
 * Missing optional collections are initialized to empty arrays. Invalid collection
 * entries are rejected rather than silently discarded.
 */
export function parseCVData(value: unknown): CVData {
  if (!isRecord(value) || !isRecord(value.personalInfo)) {
    throw new Error("Invalid CV data: personal information is missing.");
  }

  const personal = value.personalInfo;
  const experienceInput = value.experience ?? [];
  const educationInput = value.education ?? [];
  const projectsInput = value.projects ?? [];
  const skillsInput = value.skills ?? [];

  if (
    !Array.isArray(experienceInput) ||
    !Array.isArray(educationInput) ||
    !Array.isArray(projectsInput) ||
    !Array.isArray(skillsInput)
  ) {
    throw new Error("Invalid CV data: one or more CV sections have an incorrect format.");
  }

  const experience: Experience[] = experienceInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid work experience entry at position ${index + 1}.`);
    return {
      id: asString(item.id) || createEntryId("experience", index),
      company: asString(item.company),
      position: asString(item.position),
      location: asString(item.location),
      startDate: asString(item.startDate),
      endDate: asString(item.endDate),
      current: item.current === true,
      description: asString(item.description),
    };
  });

  const education: Education[] = educationInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid education entry at position ${index + 1}.`);
    return {
      id: asString(item.id) || createEntryId("education", index),
      institution: asString(item.institution),
      degree: asString(item.degree),
      fieldOfStudy: asString(item.fieldOfStudy),
      location: asString(item.location),
      startDate: asString(item.startDate),
      endDate: asString(item.endDate),
      current: item.current === true,
      description: asString(item.description),
    };
  });

  const projects: Project[] = projectsInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid project entry at position ${index + 1}.`);
    return {
      id: asString(item.id) || createEntryId("project", index),
      name: asString(item.name),
      description: asString(item.description),
      technologies: asStringArray(item.technologies, "project technologies"),
      link: asString(item.link),
    };
  });

  const skills: SkillCategory[] = skillsInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid skill category at position ${index + 1}.`);
    return {
      id: asString(item.id) || createEntryId("skills", index),
      name: asString(item.name),
      skills: asStringArray(item.skills, "skills"),
    };
  });

  return {
    personalInfo: {
      fullName: asString(personal.fullName),
      email: asString(personal.email),
      phone: asString(personal.phone),
      location: asString(personal.location),
      website: asString(personal.website),
      summary: asString(personal.summary),
    },
    experience,
    education,
    projects,
    skills,
    languages: asStringArray(value.languages, "languages"),
    certifications: asStringArray(value.certifications, "certifications"),
  };
}

/** Validates the full AI tailoring response before it enters application state. */
export function parseTailoredCVResult(value: unknown): TailoredCVResult {
  if (!isRecord(value) || !isRecord(value.analysis)) {
    throw new Error("The AI response is incomplete. Please try tailoring the CV again.");
  }

  const analysis = value.analysis;
  const matchScore = analysis.matchScore;

  if (
    typeof matchScore !== "number" ||
    !Number.isFinite(matchScore) ||
    matchScore < 0 ||
    matchScore > 100
  ) {
    throw new Error("The AI response contains an invalid job-description alignment score.");
  }

  if (
    typeof analysis.summaryOfChanges !== "string" ||
    !Array.isArray(analysis.keywordsMatched) ||
    !Array.isArray(analysis.keywordsMissing) ||
    !Array.isArray(analysis.interviewTips)
  ) {
    throw new Error("The AI response contains an invalid analysis section.");
  }

  return {
    tailoredCV: parseCVData(value.tailoredCV),
    analysis: {
      matchScore,
      keywordsMatched: asStringArray(analysis.keywordsMatched, "matched keywords"),
      keywordsMissing: asStringArray(analysis.keywordsMissing, "missing keywords"),
      summaryOfChanges: analysis.summaryOfChanges,
      interviewTips: asStringArray(analysis.interviewTips, "interview tips"),
    },
  };
}
