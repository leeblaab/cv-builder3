import React from "react";
import { Copy, Trash2, Pencil, Star, FileText, Briefcase, Archive, ArchiveRestore } from "lucide-react";
import { CVDocument, CVWorkspace } from "../types";

interface CVLibraryProps {
  workspace: CVWorkspace;
  onOpenDocument: (documentId: string) => void;
  onCreateFromMaster: (title: string, targetRole: string) => void;
  onDuplicate: (documentId: string) => void;
  onRename: (documentId: string, title: string) => void;
  onDelete: (documentId: string) => void;
  onArchive: (documentId: string) => void;
  onRestore: (documentId: string) => void;
  onEditMaster: () => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function CVLibrary({
  workspace,
  onOpenDocument,
  onCreateFromMaster,
  onDuplicate,
  onRename,
  onDelete,
  onArchive,
  onRestore,
  onEditMaster,
}: CVLibraryProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftTitle, setDraftTitle] = React.useState("");
  const [renameError, setRenameError] = React.useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({ title: "", targetRole: "" });
  const [createError, setCreateError] = React.useState<string | null>(null);

  const [showArchived, setShowArchived] = React.useState(false);

  const master = workspace.masterProfile;
  const experienceCount = master.profileData.experience.length;
  const skillsCount = master.profileData.skills.reduce((sum, cat) => sum + cat.skills.length, 0);
  const activeDocs = workspace.documents.filter((doc) => !doc.archivedAt);
  const archivedDocs = workspace.documents.filter((doc) => doc.archivedAt);

  const startRename = (doc: CVDocument) => {
    setEditingId(doc.id);
    setDraftTitle(doc.title);
    setRenameError(null);
  };

  const commitRename = (doc: CVDocument) => {
    try {
      onRename(doc.id, draftTitle);
      setEditingId(null);
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : "Rename failed.");
    }
  };

  const submitCreate = () => {
    if (!createForm.title.trim()) {
      setCreateError("A title is required.");
      return;
    }
    try {
      onCreateFromMaster(createForm.title, createForm.targetRole);
      setShowCreateForm(false);
      setCreateForm({ title: "", targetRole: "" });
      setCreateError(null);
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Could not create the document.");
    }
  };

  const renderCard = (doc: CVDocument, archived: boolean) => {
    const isActive = doc.id === workspace.activeDocumentId;
    return (
      <div
        key={doc.id}
        className={`rounded-2xl border p-4 flex flex-col gap-3 transition ${
          isActive
            ? "border-emerald-300 bg-emerald-50/40 shadow-xs"
            : archived
              ? "border-gray-100 bg-gray-50/60"
              : "border-gray-100 bg-white"
        }`}
        id={`library-card-${doc.id}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {editingId === doc.id ? (
              <div className="space-y-1.5">
                <input
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") commitRename(doc);
                    if (event.key === "Escape") setEditingId(null);
                  }}
                  autoFocus
                  maxLength={120}
                  className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  aria-label="Document title"
                />
                {renameError && <p className="text-[11px] text-rose-600 font-semibold">{renameError}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={() => commitRename(doc)} className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer">Save</button>
                  <button type="button" onClick={() => setEditingId(null)} className="text-[11px] font-semibold text-gray-400 hover:text-gray-600 cursor-pointer">Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <h4 dir="auto" className={`text-sm font-black truncate ${archived ? "text-gray-500" : "text-gray-900"}`}>{doc.title}</h4>
                {doc.targetRole && <p dir="auto" className="text-[11px] text-gray-500 mt-0.5 truncate">{doc.targetRole}</p>}
              </>
            )}
          </div>
          {isActive && !archived && (
            <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 bg-emerald-100 px-2 py-1 rounded-md shrink-0">
              <Star className="w-3 h-3" /> Active
            </span>
          )}
          {archived && (
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-gray-400 bg-gray-100 px-2 py-1 rounded-md shrink-0">
              Archived
            </span>
          )}
        </div>

        <p className="text-[11px] text-gray-400">
          v{doc.version} · {doc.cvData.experience.length} roles · PDF: {doc.templateId === "executive" ? "Executive" : "ATS Professional"} · updated {formatDate(doc.updatedAt)}
        </p>

        <div className="flex flex-wrap items-center gap-2 mt-auto">
          {archived ? (
            <button
              type="button"
              onClick={() => onRestore(doc.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer bg-gray-900 text-white hover:bg-gray-800"
              id={`library-restore-${doc.id}`}
            >
              <ArchiveRestore className="w-3.5 h-3.5" /> Restore
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDocument(doc.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                isActive ? "bg-emerald-600 text-white" : "bg-gray-900 text-white hover:bg-gray-800"
              }`}
              id={`library-open-${doc.id}`}
            >
              {isActive ? "In Editor" : "Open"}
            </button>
          )}
          <button
            type="button"
            onClick={() => startRename(doc)}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
            aria-label={`Rename ${doc.title}`}
            title="Rename"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {!archived && (
            <>
              <button
                type="button"
                onClick={() => onDuplicate(doc.id)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                aria-label={`Duplicate ${doc.title}`}
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onArchive(doc.id)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                aria-label={`Archive ${doc.title}`}
                title="Archive"
                id={`library-archive-${doc.id}`}
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) onDelete(doc.id);
            }}
            className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer ml-auto"
            aria-label={`Delete ${doc.title}`}
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5" id="cv-library-panel">
      {/* Master Profile card */}
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="bg-emerald-600 text-white p-2.5 rounded-xl shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700">Source of truth</p>
            <h3 className="text-sm font-black text-gray-900">{master.title}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              v{master.version} · {experienceCount} role{experienceCount === 1 ? "" : "s"} · {skillsCount} skills · updated {formatDate(master.updatedAt)}
            </p>
            <p className="text-[11px] text-gray-400 mt-1">
              Editing the master profile never rewrites existing CV documents below.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditMaster}
            className="px-3.5 py-1.5 text-xs font-bold bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 rounded-xl transition cursor-pointer"
            id="library-edit-master-btn"
          >
            Edit Master Profile
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm((open) => !open)}
            className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition cursor-pointer shadow-xs"
            id="library-create-from-master-btn"
          >
            + New CV From Master
          </button>
        </div>
      </div>

      {/* Inline create-from-master form (replaces window.prompt) */}
      {showCreateForm && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3" id="library-create-form">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500">CV title</span>
              <input
                value={createForm.title}
                onChange={(event) => setCreateForm((form) => ({ ...form, title: event.target.value }))}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitCreate();
                  if (event.key === "Escape") setShowCreateForm(false);
                }}
                autoFocus
                maxLength={120}
                placeholder="e.g. Company A — Backend Role"
                className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                aria-label="New CV title"
                id="library-create-title-input"
              />
            </label>
            <label className="block">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-500">Target role (optional)</span>
              <input
                value={createForm.targetRole}
                onChange={(event) => setCreateForm((form) => ({ ...form, targetRole: event.target.value }))}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitCreate();
                  if (event.key === "Escape") setShowCreateForm(false);
                }}
                maxLength={120}
                placeholder="e.g. Senior Electrical Engineer"
                className="mt-1 w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                aria-label="New CV target role"
                id="library-create-role-input"
              />
            </label>
          </div>
          {createError && <p className="text-[11px] text-rose-600 font-semibold">{createError}</p>}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={submitCreate}
              className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition cursor-pointer"
              id="library-create-submit-btn"
            >
              Create CV
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setCreateError(null);
              }}
              className="text-[11px] font-semibold text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Active document grid */}
      {activeDocs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center space-y-2">
          <FileText className="w-8 h-8 text-gray-300 mx-auto" />
          <p className="text-sm font-bold text-gray-600">No CV documents yet</p>
          <p className="text-xs text-gray-400">Create one from your Master Profile to start a role-specific version.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3" id="library-document-grid">
          {activeDocs.map((doc) => renderCard(doc, false))}
        </div>
      )}

      {/* Archived documents */}
      {archivedDocs.length > 0 && (
        <div className="space-y-2" id="library-archived-section">
          <button
            type="button"
            onClick={() => setShowArchived((open) => !open)}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-gray-700 cursor-pointer"
            id="library-archived-toggle"
          >
            <Archive className="w-3.5 h-3.5" />
            Archived ({archivedDocs.length})
            <span className="text-[10px]">{showArchived ? "Hide" : "Show"}</span>
          </button>
          {showArchived && (
            <div className="grid sm:grid-cols-2 gap-3">{archivedDocs.map((doc) => renderCard(doc, true))}</div>
          )}
        </div>
      )}
    </div>
  );
}

