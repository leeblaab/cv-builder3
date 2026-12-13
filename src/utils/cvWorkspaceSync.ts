import { CVData, CVDocument, CVTemplateId, CVThemeId, CVWorkspace, TemplateStyle } from "../types";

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
  previewStyle: TemplateStyle;
  templateId: CVTemplateId;
}

/**
 * The document-level theme id used by the workspace schema. It overlaps the
 * App's `TemplateStyle` on "classic"/"modern"; the workspace theme vocabulary
 * ("charcoal") has no live editor style and vice versa ("tech"/"creative"),
 * so the mapping below keeps persisted documents inside the intersection.
 */
const SHARED_THEME_IDS: TemplateStyle[] = ["classic", "modern"];

function sharedThemeFrom(templateStyle: TemplateStyle): CVThemeId {
  return SHARED_THEME_IDS.includes(templateStyle)
    ? (templateStyle as CVThemeId)
    : "classic";
}

/** Editor style for a document (falls back when its stored theme is unusable). */
export function documentThemeStyle(document: CVDocument): TemplateStyle {
  return SHARED_THEME_IDS.includes(document.themeId as TemplateStyle)
    ? (document.themeId as TemplateStyle)
    : "modern";
}

/** Stamps the legacy editor state (content + per-document styles) into the
 * active document before switching. Style changes bump the version too. */
export function commitActiveDocument(
  workspace: CVWorkspace,
  liveCvData: CVData,
  liveTailorResult: unknown,
  liveStyles?: { previewStyle?: TemplateStyle; templateId?: CVTemplateId }
): CVWorkspace {
  const active = workspace.documents.find((doc) => doc.id === workspace.activeDocumentId);
  if (!active) return workspace;

  const tailorSnapshot = extractTailoredCv(liveTailorResult);
  const nextCv = tailorSnapshot ?? liveCvData;

  const nextTheme = liveStyles?.previewStyle ? sharedThemeFrom(liveStyles.previewStyle) : active.themeId;
  const nextTemplate = liveStyles?.templateId ?? active.templateId;

  const cvChanged = JSON.stringify(nextCv) !== JSON.stringify(active.cvData);
  const themeChanged = nextTheme !== active.themeId;
  const templateChanged = nextTemplate !== active.templateId;
  if (!cvChanged && !themeChanged && !templateChanged) return workspace;

  const documents = workspace.documents.map((doc) =>
    doc.id === active.id
      ? {
          ...doc,
          cvData: JSON.parse(JSON.stringify(nextCv)) as CVData,
          themeId: nextTheme,
          templateId: nextTemplate,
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
