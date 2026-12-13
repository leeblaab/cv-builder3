import { useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";
import { CVData, CVDocument, CVWorkspace } from "../types";
import { loadOrMigrateWorkspace, saveStoredWorkspace } from "../utils/cvWorkspaceStorage";

/**
 * Owns the CV workspace aggregate for the signed-in user (or guest sandbox).
 *
 * Persistence today is browser-local (localStorage); the Supabase workspace
 * tables stay blocked behind the live schema/RLS review, while the legacy
 * `users.cv_data` autosave path in App remains untouched and authoritative
 * for the single-CV contract.
 */
export default function useCvWorkspace(
  user: User | null,
  isGuestMode: boolean,
  legacyCVData: CVData
) {
  const [workspace, setWorkspace] = useState<CVWorkspace | null>(null);

  const storageUserId = user?.id ?? (isGuestMode ? "guest" : null);

  // Load (or one-time migrate) the workspace whenever the identity changes.
  useEffect(() => {
    if (!storageUserId) {
      setWorkspace(null);
      return;
    }
    setWorkspace(loadOrMigrateWorkspace(storageUserId, legacyCVData));
    // legacyCVData intentionally excluded: it is only a migration seed, and
    // re-running on every edit would fight the live workspace state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageUserId]);

  // Persist every workspace change for the current identity.
  useEffect(() => {
    if (storageUserId && workspace) saveStoredWorkspace(storageUserId, workspace);
  }, [storageUserId, workspace]);

  const activeDocument: CVDocument | null =
    workspace?.documents.find((doc) => doc.id === workspace.activeDocumentId) ?? null;

  return { workspace, setWorkspace, activeDocument };
}
