import assert from "node:assert/strict";
import test from "node:test";
import { CVData } from "../types";
import { createLegacyWorkspace } from "./cvWorkspaceMigration";

const legacyCV: CVData = {
  personalInfo: {
    fullName: "Alex Candidate",
    email: "alex@example.com",
    phone: "",
    location: "",
    website: "",
    summary: "Experienced professional.",
  },
  experience: [],
  education: [],
  projects: [],
  skills: [],
  languages: [],
  certifications: [],
};

test("legacy CV conversion creates a master profile and one linked CV document", () => {
  const workspace = createLegacyWorkspace(
    "user-123",
    legacyCV,
    "2026-12-13T10:00:00.000Z",
    (prefix) => `${prefix}-test-id`
  );

  assert.equal(workspace.masterProfile.userId, "user-123");
  assert.equal(workspace.masterProfile.title, "Master Career Profile");
  assert.equal(workspace.initialDocument.userId, "user-123");
  assert.equal(workspace.initialDocument.profileId, workspace.masterProfile.id);
  assert.equal(workspace.initialDocument.title, "Alex Candidate — CV");
  assert.equal(workspace.initialDocument.templateId, "ats-professional");
  assert.equal(workspace.initialDocument.themeId, "classic");
  assert.equal(workspace.initialDocument.sourceProfileVersion, 1);
});

test("legacy CV conversion creates independent copies of the CV data", () => {
  const workspace = createLegacyWorkspace(
    "user-123",
    legacyCV,
    "2026-12-13T10:00:00.000Z",
    (prefix) => `${prefix}-${prefix === "profile" ? "one" : "two"}`
  );

  assert.notEqual(workspace.masterProfile.profileData, workspace.initialDocument.cvData);
  assert.notEqual(
    workspace.masterProfile.profileData.personalInfo,
    workspace.initialDocument.cvData.personalInfo
  );

  workspace.initialDocument.cvData.personalInfo.fullName = "Edited CV Name";
  assert.equal(workspace.masterProfile.profileData.personalInfo.fullName, "Alex Candidate");
});

test("legacy CV conversion rejects missing account ownership", () => {
  assert.throws(
    () => createLegacyWorkspace(" ", legacyCV),
    /user ID is required/
  );
});
