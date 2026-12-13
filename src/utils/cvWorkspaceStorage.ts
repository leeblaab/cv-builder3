import { CVData, CVDocument, CVWorkspace, MasterCareerProfile } from "../types";
import { parseCVData } from "./cvValidation";
import { createWorkspaceFromLegacy } from "./cvWorkspace";

/**
 * Browser-local persistence for the CV workspace (Phase 2 stopgap).
 *
 * The durable workspace home is Supabase, but the live schema/RLS review is
 * blocked, so the workspace aggregate is persisted in localStorage keyed by
 * user id ("guest" for sandbox mode). Legacy `users.cv_data` /
 * `users.tailor_result` cloud writes remain untouched and authoritative for
 * the single-CV contract; this store only carries the multi-document view.
 */

export const WORKSPACE_STORAGE_PREFIX = "cvbuilder3:workspace:";

function workspaceKey(userId: string): string {
  return `${WORKSPACE_STORAGE_PREFIX}${userId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asIsoDate(value: unknown, fallback: string): string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : fallback;
}

function asVersion(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;
}

/**
 * Validates a parsed JSON blob into a CVWorkspace, sanitizing every CV
 * payload through the shared runtime validator. Corrupt or partial entries
 * (older schema, hand-edited storage) return null so callers can re-migrate.
 */
export function parseStoredWorkspace(raw: unknown): CVWorkspace | null {
  if (!isRecord(raw)) return null;
  if (raw.activeDocumentId !== null && typeof raw.activeDocumentId !== "string") return null;

  const profile = raw.masterProfile;
  if (!isRecord(profile)) return null;
  if (typeof profile.id !== "string" || typeof profile.userId !== "string") return null;

  let profileData: CVData;
  try {
    profileData = parseCVData(profile.profileData);
  } catch {
    return null;
  }

  const masterProfile: MasterCareerProfile = {
    id: profile.id,
    userId: profile.userId,
    title: typeof profile.title === "string" && profile.title.trim() ? profile.title : "Master Career Profile",
    profileData,
    version: asVersion(profile.version),
    createdAt: asIsoDate(profile.createdAt, new Date().toISOString()),
    updatedAt: asIsoDate(profile.updatedAt, new Date().toISOString()),
  };

  if (!Array.isArray(raw.documents)) return null;
  const documents: CVDocument[] = [];
  for (const doc of raw.documents) {
    if (!isRecord(doc) || typeof doc.id !== "string") return null;
    let cvData: CVData;
    try {
      cvData = parseCVData(doc.cvData);
    } catch {
      return null;
    }
    documents.push({
      id: doc.id,
      userId: typeof doc.userId === "string" ? doc.userId : masterProfile.userId,
      profileId: typeof doc.profileId === "string" ? doc.profileId : masterProfile.id,
      title: typeof doc.title === "string" && doc.title.trim() ? doc.title : "Untitled CV",
      targetRole: typeof doc.targetRole === "string" ? doc.targetRole : "",
      cvData,
      templateId: doc.templateId === "executive" ? "executive" : "ats-professional",
      themeId: doc.themeId === "modern" || doc.themeId === "charcoal" ? doc.themeId : "classic",
      sourceProfileVersion: asVersion(doc.sourceProfileVersion),
      version: asVersion(doc.version),
      createdAt: asIsoDate(doc.createdAt, new Date().toISOString()),
      updatedAt: asIsoDate(doc.updatedAt, new Date().toISOString()),
      ...(typeof doc.archivedAt === "string" ? { archivedAt: doc.archivedAt } : {}),
    });
  }

  const activeDocumentId =
    typeof raw.activeDocumentId === "string" && documents.some((doc) => doc.id === raw.activeDocumentId && !doc.archivedAt)
      ? raw.activeDocumentId
      : documents.find((doc) => !doc.archivedAt)?.id ?? null;

  return { masterProfile, documents, activeDocumentId };
}

export function loadStoredWorkspace(userId: string): CVWorkspace | null {
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    if (!raw) return null;
    return parseStoredWorkspace(JSON.parse(raw));
  } catch (error) {
    console.error(`[workspace] Failed to load stored workspace for ${userId}:`, error);
    return null;
  }
}

/** Best-effort write: quota or privacy-mode failures are logged, never thrown. */
export function saveStoredWorkspace(userId: string, workspace: CVWorkspace): void {
  try {
    localStorage.setItem(workspaceKey(userId), JSON.stringify(workspace));
  } catch (error) {
    console.error(`[workspace] Failed to persist workspace for ${userId}:`, error);
  }
}

export function clearStoredWorkspace(userId: string): void {
  try {
    localStorage.removeItem(workspaceKey(userId));
  } catch {
    /* ignore */
  }
}

/** Loads the stored workspace for a user, or migrates legacy CV data once. */
export function loadOrMigrateWorkspace(userId: string, legacyCVData: CVData): CVWorkspace {
  const existing = loadStoredWorkspace(userId);
  if (existing) return existing;
  const migrated = createWorkspaceFromLegacy(userId, legacyCVData);
  saveStoredWorkspace(userId, migrated);
  return migrated;
}
