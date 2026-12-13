import { CVData, CVDocument, MasterCareerProfile } from "../types";

export interface LegacyWorkspace {
  masterProfile: MasterCareerProfile;
  initialDocument: CVDocument;
}

function createId(prefix: string): string {
  const id =
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${id}`;
}

function cloneCVData(data: CVData): CVData {
  return JSON.parse(JSON.stringify(data)) as CVData;
}

/**
 * Converts the existing single-CV account model into a Master Profile plus
 * one independent CV document. This is a pure, non-persistent migration helper:
 * it does not read or write Supabase and is safe to exercise in tests.
 */
export function createLegacyWorkspace(
  userId: string,
  legacyCVData: CVData,
  timestamp = new Date().toISOString(),
  idFactory: (prefix: string) => string = createId
): LegacyWorkspace {
  if (!userId.trim()) {
    throw new Error("A user ID is required to create a CV workspace.");
  }

  const masterProfileId = idFactory("profile");
  const documentId = idFactory("cv");

  const masterProfile: MasterCareerProfile = {
    id: masterProfileId,
    userId,
    title: "Master Career Profile",
    profileData: cloneCVData(legacyCVData),
    version: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const fullName = legacyCVData.personalInfo.fullName.trim();
  const initialDocument: CVDocument = {
    id: documentId,
    userId,
    profileId: masterProfileId,
    title: fullName ? `${fullName} — CV` : "My CV",
    targetRole: "",
    cvData: cloneCVData(legacyCVData),
    templateId: "ats-professional",
    themeId: "classic",
    sourceProfileVersion: 1,
    version: 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return { masterProfile, initialDocument };
}
