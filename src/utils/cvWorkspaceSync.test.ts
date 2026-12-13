import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { initialCV } from "../initialCV";
import {
  createWorkspaceFromLegacy,
  createWorkspaceDocument,
  updateWorkspaceDocumentData,
  setActiveWorkspaceDocument,
} from "./cvWorkspace";
import { commitActiveDocument, extractTailoredCv, documentEditorContent } from "./cvWorkspaceSync";

function ids() { let count = 0; return (prefix: string) => `${prefix}-test-${++count}`; }

describe("workspace sync helpers", () => {
  it("commits live edits into the active document only", () => {
    const ws = createWorkspaceDocument(createWorkspaceFromLegacy("u", initialCV, "t0", ids()), { title: "B" }, "t0", ids());
    const live = { ...initialCV, personalInfo: { ...initialCV.personalInfo, fullName: "Live Edit" } };
    const committed = commitActiveDocument(ws, live, null);
    const activeId = ws.activeDocumentId!;
    const active = committed.documents.find((d) => d.id === activeId)!;
    const other = committed.documents.find((d) => d.id !== activeId)!;
    assert.equal(active.cvData.personalInfo.fullName, "Live Edit");
    assert.notEqual(other.cvData.personalInfo.fullName, "Live Edit");
    assert.equal(active.version, ws.documents.find((d) => d.id === activeId)!.version + 1);
  });

  it("returns the same workspace when nothing changed", () => {
    const ws = createWorkspaceFromLegacy("u", initialCV, "t0", ids());
    assert.equal(commitActiveDocument(ws, initialCV, null), ws);
  });

  it("prefers a tailored result snapshot over the base editor state", () => {
    const ws = createWorkspaceFromLegacy("u", initialCV, "t0", ids());
    const tailored = { ...initialCV, personalInfo: { ...initialCV.personalInfo, fullName: "Tailored" } };
    const committed = commitActiveDocument(ws, initialCV, { tailoredCV: tailored, analysis: {} });
    assert.equal(committed.documents[0].cvData.personalInfo.fullName, "Tailored");
  });

  it("switching documents gives each one its own content back", () => {
    let ws = createWorkspaceFromLegacy("u", initialCV, "t0", ids());
    ws = createWorkspaceDocument(ws, { title: "Second" }, "t0", ids());
    const first = ws.documents[0]; const second = ws.documents[1];
    ws = updateWorkspaceDocumentData(ws, second.id, { ...initialCV, personalInfo: { ...initialCV.personalInfo, fullName: "DocTwo" } }, "t1");
    ws = setActiveWorkspaceDocument(ws, first.id);
    assert.equal(documentEditorContent(ws.documents.find((d) => d.id === first.id)!).cvData.personalInfo.fullName, initialCV.personalInfo.fullName);
    assert.equal(documentEditorContent(ws.documents.find((d) => d.id === second.id)!).cvData.personalInfo.fullName, "DocTwo");
  });

  it("extractTailoredCv tolerates null and partial values", () => {
    assert.equal(extractTailoredCv(null), null);
    assert.equal(extractTailoredCv({}), null);
    assert.equal(extractTailoredCv({ tailoredCV: "nope" }), null);
  });
});
