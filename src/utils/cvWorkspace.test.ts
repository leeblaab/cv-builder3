import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { initialCV } from "../initialCV";
import { createWorkspaceFromLegacy, createWorkspaceDocument, duplicateWorkspaceDocument, renameWorkspaceDocument, updateWorkspaceDocumentData, updateWorkspaceMasterProfile, setActiveWorkspaceDocument, archiveWorkspaceDocument, restoreWorkspaceDocument, deleteWorkspaceDocument } from "./cvWorkspace";
function ids() { let count = 0; return (prefix: string) => `${prefix}-test-${++count}`; }
describe("CV workspace operations", () => {
  it("creates a profile and a separate initial document", () => {
    const ws = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    assert.equal(ws.documents.length, 1); assert.equal(ws.activeDocumentId, ws.documents[0].id);
    assert.notEqual(ws.masterProfile.profileData, ws.documents[0].cvData);
    assert.notEqual(ws.masterProfile.profileData.experience, ws.documents[0].cvData.experience);
  });
  it("creates and duplicates independent documents", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const second = createWorkspaceDocument(base, { title: "Plant Manager", targetRole: "Plant Manager" }, "t1", ids());
    assert.equal(second.documents[1].targetRole, "Plant Manager"); assert.equal(second.activeDocumentId, second.documents[1].id);
    assert.notEqual(base.documents[0].cvData, second.documents[1].cvData);
    const duplicated = duplicateWorkspaceDocument(second, base.documents[0].id, "t2", ids());
    assert.equal(duplicated.documents[2].title, `${base.documents[0].title} (Copy)`);
    assert.notEqual(duplicated.documents[2].id, base.documents[0].id);
    assert.notEqual(duplicated.documents[2].cvData.experience, base.documents[0].cvData.experience);
  });
  it("renames a document without changing siblings", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const ws = createWorkspaceDocument(base, { title: "Second" }, "t1", ids());
    const renamed = renameWorkspaceDocument(ws, base.documents[0].id, " Targeted CV ", "t2");
    assert.equal(renamed.documents[0].title, "Targeted CV"); assert.equal(renamed.documents[1].title, "Second");
    assert.equal(renamed.documents[0].version, 2);
  });
  it("updates one document without mutating siblings or the master", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const ws = createWorkspaceDocument(base, { title: "Second" }, "t1", ids());
    const edited = structuredClone(initialCV); edited.personalInfo.fullName = "Edited Candidate";
    const updated = updateWorkspaceDocumentData(ws, base.documents[0].id, edited, "t2");
    assert.equal(updated.documents[0].cvData.personalInfo.fullName, "Edited Candidate");
    assert.equal(updated.documents[1].cvData.personalInfo.fullName, initialCV.personalInfo.fullName);
    assert.equal(updated.masterProfile.profileData.personalInfo.fullName, initialCV.personalInfo.fullName);
    assert.equal(updated.documents[0].version, 2);
  });
  it("updates the master without silently rewriting existing documents", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const edited = structuredClone(initialCV); edited.personalInfo.summary = "Updated master";
    const updated = updateWorkspaceMasterProfile(base, edited, "t1");
    assert.equal(updated.masterProfile.version, 2);
    assert.equal(updated.masterProfile.profileData.personalInfo.summary, "Updated master");
    assert.equal(updated.documents[0].cvData.personalInfo.summary, initialCV.personalInfo.summary);
  });
  it("switches and deletes documents with a valid active selection", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const ws = createWorkspaceDocument(base, { title: "Second" }, "t1", ids());
    const switched = setActiveWorkspaceDocument(ws, base.documents[0].id);
    const deleted = deleteWorkspaceDocument(switched, base.documents[0].id);
    assert.equal(deleted.activeDocumentId, ws.documents[1].id); assert.equal(deleted.documents.length, 1);
    const empty = deleteWorkspaceDocument(deleted, ws.documents[1].id);
    assert.equal(empty.activeDocumentId, null); assert.equal(empty.documents.length, 0);
  });
  it("rejects missing documents and invalid titles", () => {
    const ws = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    assert.throws(() => renameWorkspaceDocument(ws, "missing", "Name"), /could not be found/);
    assert.throws(() => renameWorkspaceDocument(ws, ws.documents[0].id, "  "), /title is required/);
    assert.throws(() => duplicateWorkspaceDocument(ws, "missing"), /could not be found/);
  });
  it("archives a document and clears the active pointer when needed", () => {
    const base = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const ws = createWorkspaceDocument(base, { title: "Second" }, "t1", ids());
    const secondId = ws.activeDocumentId!; // the new doc is active
    const firstId = base.documents[0].id;
    const archived = archiveWorkspaceDocument(ws, secondId, "t2");
    assert.equal(archived.documents[1].archivedAt, "t2");
    assert.equal(archived.activeDocumentId, null); // archiving the active doc leaves no selection
    // Archiving the non-active doc keeps the active pointer.
    const archived2 = archiveWorkspaceDocument(ws, firstId, "t3");
    assert.equal(archived2.activeDocumentId, secondId);
    // Archiving twice is a no-op; unknown id throws.
    assert.equal(archiveWorkspaceDocument(archived, secondId, "t4"), archived);
    assert.throws(() => archiveWorkspaceDocument(ws, "missing"), /could not be found/);
  });
  it("restores an archived document without bumping its version", () => {
    const ws = createWorkspaceFromLegacy("user-1", initialCV, "t0", ids());
    const docId = ws.documents[0].id;
    const archived = archiveWorkspaceDocument(ws, docId, "t2");
    const restored = restoreWorkspaceDocument(archived, docId);
    assert.equal(restored.documents[0].archivedAt, null);
    assert.equal(restored.documents[0].version, archived.documents[0].version);
    // Restore of a live doc is a no-op; unknown id throws.
    assert.equal(restoreWorkspaceDocument(ws, docId), ws);
    assert.throws(() => restoreWorkspaceDocument(ws, "missing"), /could not be found/);
  });
});
