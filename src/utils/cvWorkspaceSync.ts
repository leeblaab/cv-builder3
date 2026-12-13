import { CVData, CVDocument, CVWorkspace } from "../types";

/**
 * Server-free mirror of a CVWorkspace onto the legacy single-CV App state.
 *
 * App currently owns plain `cvData`/`tailorResult` state (and the legacy
 * Supabase `users.cv_data` autosave). These helpers move the active
 * document's content in and out of that state when the user switches CVs,
 * without introducing a second source of truth.
 */

export interface DocumentSnapshot {
  cvData: CVData;
  tailorResult: unknown;
  previewStyle: string;
}

/** Stamps the legacy editor state into the active document before switching. */
export function commitActiveDocument(
  workspace: CVWorkspace,
  liveCvData: CVData,
  liveTailorResult: unknown
): CVWorkspace {
  const active = workspace.documents.find((doc) => doc.id === workspace.activeDocumentId);
  if (!active) return workspace;

  const tailorSnapshot = extractTailoredCv(liveTailorResult);
  const nextCv = tailorSnapshot ?? liveCvData;

  const cvChanged = JSON.stringify(nextCv) !== JSON.stringify(active.cvData);
  if (!cvChanged) return workspace;

  const documents = workspace.documents.map((doc) =>
    doc.id === active.id
      ? {
          ...doc,
          cvData: JSON.parse(JSON.stringify(nextCv)) as CVData,
          version: doc.version + 1,
          updatedAt: new Date().toISOString(),
        }
      : doc
  );
  return { ...workspace, documents };
}

/** Pulls the tailored CV payload out of a TailoredCVResult-like value. */
export function extractTailoredCv(tailorResult: unknown): CVData | null {
  if (
    typeof tailorResult === "object" &&
    tailorResult !== null &&
    "tailoredCV" in tailorResult &&
    typeof (tailorResult as { tailoredCV: unknown }).tailoredCV === "object"
  ) {
    return (tailorResult as { tailoredCV: CVData }).tailoredCV;
  }
  return null;
}

/** Content shown in the editor for a document (used when switching to it). */
export function documentEditorContent(document: CVDocument): { cvData: CVData } {
  return { cvData: JSON.parse(JSON.stringify(document.cvData)) as CVData };
}
