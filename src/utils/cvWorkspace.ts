import { CVData, CVDocument, CVWorkspace, MasterCareerProfile } from "../types";
import { createLegacyWorkspace } from "./cvWorkspaceMigration";

export interface WorkspaceDocumentOptions {
  title?: string;
  targetRole?: string;
  templateId?: CVDocument["templateId"];
  themeId?: CVDocument["themeId"];
}
export type WorkspaceIdFactory = (prefix: string) => string;
function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
function createId(prefix: string): string {
  const value = typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${value}`;
}
function assertTitle(title: string): string {
  const normalized = title.trim();
  if (!normalized) throw new Error("A CV document title is required.");
  if (normalized.length > 120) throw new Error("CV document titles must be 120 characters or fewer.");
  return normalized;
}
export function createWorkspaceFromLegacy(userId: string, legacyCVData: CVData, timestamp = new Date().toISOString(), idFactory: WorkspaceIdFactory = createId): CVWorkspace {
  const legacy = createLegacyWorkspace(userId, legacyCVData, timestamp, idFactory);
  return { masterProfile: legacy.masterProfile, documents: [legacy.initialDocument], activeDocumentId: legacy.initialDocument.id };
}
export function createWorkspaceDocument(workspace: CVWorkspace, options: WorkspaceDocumentOptions = {}, timestamp = new Date().toISOString(), idFactory: WorkspaceIdFactory = createId): CVWorkspace {
  const profile = workspace.masterProfile;
  const document: CVDocument = {
    id: idFactory("cv"), userId: profile.userId, profileId: profile.id,
    title: assertTitle(options.title ?? "New CV"), targetRole: options.targetRole?.trim() ?? "",
    cvData: clone(profile.profileData), templateId: options.templateId ?? "ats-professional",
    themeId: options.themeId ?? "classic", sourceProfileVersion: profile.version,
    version: 1, createdAt: timestamp, updatedAt: timestamp,
  };
  return { ...workspace, documents: [...workspace.documents, document], activeDocumentId: document.id };
}
export function duplicateWorkspaceDocument(workspace: CVWorkspace, documentId: string, timestamp = new Date().toISOString(), idFactory: WorkspaceIdFactory = createId): CVWorkspace {
  const source = workspace.documents.find((item) => item.id === documentId);
  if (!source) throw new Error("The CV document could not be found.");
  const copy: CVDocument = { ...clone(source), id: idFactory("cv"), title: assertTitle(`${source.title} (Copy)`), version: 1, createdAt: timestamp, updatedAt: timestamp };
  return { ...workspace, documents: [...workspace.documents, copy], activeDocumentId: copy.id };
}
export function renameWorkspaceDocument(workspace: CVWorkspace, documentId: string, title: string, timestamp = new Date().toISOString()): CVWorkspace {
  const normalizedTitle = assertTitle(title);
  let found = false;
  const documents = workspace.documents.map((document) => {
    if (document.id !== documentId) return document;
    found = true;
    return { ...document, title: normalizedTitle, version: document.version + 1, updatedAt: timestamp };
  });
  if (!found) throw new Error("The CV document could not be found.");
  return { ...workspace, documents };
}
export function updateWorkspaceDocumentData(workspace: CVWorkspace, documentId: string, cvData: CVData, timestamp = new Date().toISOString()): CVWorkspace {
  let found = false;
  const documents = workspace.documents.map((document) => {
    if (document.id !== documentId) return document;
    found = true;
    return { ...document, cvData: clone(cvData), version: document.version + 1, updatedAt: timestamp };
  });
  if (!found) throw new Error("The CV document could not be found.");
  return { ...workspace, documents };
}
/** Updates only the master source; existing CV documents intentionally remain unchanged. */
export function updateWorkspaceMasterProfile(workspace: CVWorkspace, profileData: CVData, timestamp = new Date().toISOString()): CVWorkspace {
  const masterProfile: MasterCareerProfile = { ...workspace.masterProfile, profileData: clone(profileData), version: workspace.masterProfile.version + 1, updatedAt: timestamp };
  return { ...workspace, masterProfile };
}
export function setActiveWorkspaceDocument(workspace: CVWorkspace, documentId: string): CVWorkspace {
  if (!workspace.documents.some((document) => document.id === documentId)) throw new Error("The CV document could not be found.");
  return { ...workspace, activeDocumentId: documentId };
}
/** Soft-archive: stamps archivedAt, clears activeDocumentId if it was active. */
export function archiveWorkspaceDocument(workspace: CVWorkspace, documentId: string, timestamp = new Date().toISOString()): CVWorkspace {
  const document = workspace.documents.find((item) => item.id === documentId);
  if (!document) throw new Error("The CV document could not be found.");
  if (document.archivedAt) return workspace;
  const documents = workspace.documents.map((item) =>
    item.id === documentId ? { ...item, archivedAt: timestamp } : item
  );
  const activeDocumentId = workspace.activeDocumentId === documentId ? null : workspace.activeDocumentId;
  return { ...workspace, documents, activeDocumentId };
}
/** Restore clears archivedAt; version is untouched (archive is not an edit). */
export function restoreWorkspaceDocument(workspace: CVWorkspace, documentId: string): CVWorkspace {
  const document = workspace.documents.find((item) => item.id === documentId);
  if (!document) throw new Error("The CV document could not be found.");
  if (!document.archivedAt) return workspace;
  const documents = workspace.documents.map((item) =>
    item.id === documentId ? { ...item, archivedAt: null } : item
  );
  return { ...workspace, documents };
}
export function deleteWorkspaceDocument(workspace: CVWorkspace, documentId: string): CVWorkspace {
  if (!workspace.documents.some((document) => document.id === documentId)) throw new Error("The CV document could not be found.");
  const documents = workspace.documents.filter((document) => document.id !== documentId);
  const activeDocumentId = workspace.activeDocumentId === documentId ? documents[0]?.id ?? null : workspace.activeDocumentId;
  return { ...workspace, documents, activeDocumentId };
}
