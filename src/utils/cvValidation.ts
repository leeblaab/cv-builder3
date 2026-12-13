import { CVData, Education, Experience, Project, SkillCategory, TailoredCVResult } from "../types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fieldName: string): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") {
    throw new Error(`Invalid CV data: ${fieldName} must be text.`);
  }
  return value;
}

function asBoolean(value: unknown, fieldName: string): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value !== "boolean") {
    throw new Error(`Invalid CV data: ${fieldName} must be true or false.`);
  }
  return value;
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
      id: asString(item.id, "experience ID") || createEntryId("experience", index),
      company: asString(item.company, "company"),
      position: asString(item.position, "position"),
      location: asString(item.location, "experience location"),
      startDate: asString(item.startDate, "experience start date"),
      endDate: asString(item.endDate, "experience end date"),
      current: asBoolean(item.current, "experience current flag"),
      description: asString(item.description, "experience description"),
    };
  });

  const education: Education[] = educationInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid education entry at position ${index + 1}.`);
    return {
      id: asString(item.id, "education ID") || createEntryId("education", index),
      institution: asString(item.institution, "institution"),
      degree: asString(item.degree, "degree"),
      fieldOfStudy: asString(item.fieldOfStudy, "field of study"),
      location: asString(item.location, "education location"),
      startDate: asString(item.startDate, "education start date"),
      endDate: asString(item.endDate, "education end date"),
      current: asBoolean(item.current, "education current flag"),
      description: asString(item.description, "education description"),
    };
  });

  const projects: Project[] = projectsInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid project entry at position ${index + 1}.`);
    return {
      id: asString(item.id, "project ID") || createEntryId("project", index),
      name: asString(item.name, "project name"),
      description: asString(item.description, "project description"),
      technologies: asStringArray(item.technologies, "project technologies"),
      link: asString(item.link, "project link"),
    };
  });

  const skills: SkillCategory[] = skillsInput.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Invalid skill category at position ${index + 1}.`);
    return {
      id: asString(item.id, "skill category ID") || createEntryId("skills", index),
      name: asString(item.name, "skill category name"),
      skills: asStringArray(item.skills, "skills"),
    };
  });

  return {
    personalInfo: {
      fullName: asString(personal.fullName, "full name"),
      email: asString(personal.email, "email"),
      phone: asString(personal.phone, "phone"),
      location: asString(personal.location, "location"),
      website: asString(personal.website, "website"),
      summary: asString(personal.summary, "professional summary"),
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
