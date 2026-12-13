import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { initialCV } from "../initialCV";
import { createWorkspaceFromLegacy, createWorkspaceDocument, deleteWorkspaceDocument } from "./cvWorkspace";
import {
  parseStoredWorkspace,
  loadOrMigrateWorkspace,
  loadStoredWorkspace,
  saveStoredWorkspace,
  WORKSPACE_STORAGE_PREFIX,
} from "./cvWorkspaceStorage";

// Minimal localStorage shim for the Node test environment.
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

function ids() { let count = 0; return (prefix: string) => `${prefix}-test-${++count}`; }

describe("workspace storage parsing", () => {
  beforeEach(() => {
    (globalThis as any).localStorage = new MemoryStorage();
  });

  it("round-trips a workspace through JSON", () => {
    const ws = createWorkspaceDocument(
      createWorkspaceFromLegacy("user-1", initialCV, "2026-01-01T00:00:00.000Z", ids()),
      { title: "Target Role CV", templateId: "executive", themeId: "modern" },
      "2026-01-02T00:00:00.000Z",
      ids()
    );
    const parsed = parseStoredWorkspace(JSON.parse(JSON.stringify(ws)));
    assert.ok(parsed);
    assert.equal(parsed!.documents.length, 2);
    assert.equal(parsed!.activeDocumentId, ws.activeDocumentId);
    assert.equal(parsed!.documents[1].templateId, "executive");
    assert.equal(parsed!.documents[1].themeId, "modern");
    assert.deepEqual(parsed!.masterProfile.profileData.personalInfo, initialCV.personalInfo);
  });

  it("falls back to the first document when the active pointer is stale", () => {
    const ws = createWorkspaceFromLegacy("user-1", initialCV, "2026-01-01T00:00:00.000Z", ids());
    const parsed = parseStoredWorkspace({ ...ws, activeDocumentId: "cv-does-not-exist" });
    assert.ok(parsed);
    assert.equal(parsed!.activeDocumentId, ws.documents[0].id);
  });

  it("rejects corrupt payloads instead of throwing", () => {
    assert.equal(parseStoredWorkspace(null), null);
    assert.equal(parseStoredWorkspace("string"), null);
    assert.equal(parseStoredWorkspace({}), null);
    assert.equal(parseStoredWorkspace({ masterProfile: {}, documents: [] }), null);
    assert.equal(parseStoredWorkspace({ masterProfile: { id: "p", userId: "u", profileData: { bogus: 1 } }, documents: [] }), null);
    assert.equal(parseStoredWorkspace({ masterProfile: { id: "p", userId: "u", profileData: initialCV }, documents: [{}] }), null);
  });

  it("normalizes missing metadata to safe defaults", () => {
    const ws = createWorkspaceFromLegacy("user-1", initialCV, "2026-01-01T00:00:00.000Z", ids());
    const loose = JSON.parse(JSON.stringify(ws));
    loose.documents[0].title = "";
    loose.documents[0].templateId = "nonsense";
    loose.documents[0].version = -3;
    const parsed = parseStoredWorkspace(loose);
    assert.ok(parsed);
    assert.equal(parsed!.documents[0].title, "Untitled CV");
    assert.equal(parsed!.documents[0].templateId, "ats-professional");
    assert.equal(parsed!.documents[0].version, 1);
  });
});

describe("workspace localStorage persistence", () => {
  beforeEach(() => {
    (globalThis as any).localStorage = new MemoryStorage();
  });

  it("migrates legacy data once and reloads the same workspace", () => {
    const first = loadOrMigrateWorkspace("user-9", initialCV);
    assert.equal(first.documents.length, 1);
    const raw = (globalThis as any).localStorage.getItem(`${WORKSPACE_STORAGE_PREFIX}user-9`);
    assert.ok(raw);
    const second = loadOrMigrateWorkspace("user-9", { ...initialCV, personalInfo: { ...initialCV.personalInfo, fullName: "Replaced" } });
    assert.deepEqual(second, first);
    assert.notEqual(second.masterProfile.profileData.personalInfo.fullName, "Replaced");
  });

  it("keeps workspaces scoped per user", () => {
    const scopedIds = ids();
    const a = loadOrMigrateWorkspace("user-a", initialCV);
    const b = loadOrMigrateWorkspace("user-b", initialCV);
    assert.notEqual(a.masterProfile.id, b.masterProfile.id);
    // Deleting the active document falls back to the remaining one.
    const switched = createWorkspaceDocument(a, { title: "Second" }, "2026-01-02T00:00:00.000Z", scopedIds);
    const activeBeforeDelete = switched.activeDocumentId!;
    saveStoredWorkspace("user-a", deleteWorkspaceDocument(switched, activeBeforeDelete));
    const reloaded = loadStoredWorkspace("user-a")!;
    assert.equal(reloaded.documents.length, 1);
    assert.equal(reloaded.activeDocumentId, a.activeDocumentId);
    assert.equal(loadStoredWorkspace("user-b")!.activeDocumentId, b.activeDocumentId);
  });
});
