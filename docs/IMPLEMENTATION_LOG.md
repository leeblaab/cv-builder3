# CV Builder 3 — Implementation Log

## 2026-12-13 — Strategy and initial foundation pass

### Product decisions
- Audience: public.
- Differentiation: professional CV quality and trustworthy AI assistance.
- Development approach: evolve the existing React/TypeScript, Express and Supabase application.
- Approved strategy: [DEVELOPMENT_STRATEGY.md](./DEVELOPMENT_STRATEGY.md).

### Branch and ownership
- Working branch: `codex/cv-builder3-professional-foundation-01`.
- Base: `main` at `987016955d7aca686cafafe08eea0a1f86ff88e3`.
- `main` has not been changed.
- No pull request has been opened and no merge has been performed.

### Implemented in this pass
- Added a runtime CV data normalizer/validator for imported and AI-generated payloads.
- Applied validation to JSON imports, parsed text/file responses and AI tailoring responses in the browser.
- Applied the same validation at the Express API boundary for AI parser results and tailoring inputs/outputs.
- Added Supabase bearer-token verification for signed-in AI API requests and a shared guest AI limit of five requests per hour per IP.
- Added a shared frontend API-header helper so signed-in import/tailoring requests send the current Supabase access token.
- Added typed Master Career Profile and independent CV Document models, plus a pure legacy-data conversion helper that creates separate copies without writing to the database.
- Added a proposed additive Supabase migration for career_profiles and cv_documents with owner-scoped RLS policies. It is committed but has NOT been applied to any database.
- Added migration instructions covering backups, staging, cross-user RLS tests and legacy-data comparison.
- Added migration-helper tests proving profile/document data isolation.
- Updated the README to describe Supabase as the active integration and document current limitations.
- Added input size limits for pasted CV text, job descriptions and uploaded documents.
- Added unit tests for valid, missing and malformed CV data and tailoring responses.
- Added a GitHub Actions workflow for type-checking, unit tests and production build.
- Replaced random React preview fallback keys with stable index-based fallbacks; imported records missing IDs receive IDs during normalization.
- Corrected unsupported marketing language around ATS outcomes and labeled the landing-page graphic as illustrative.
- Removed placeholder pricing claims from the public landing page.
- Disabled the simulated checkout UI until real billing and server-side entitlements exist.
- Removed the stale Firebase sandbox notice from the Supabase authentication screen.
- Removed authentication/configuration logs that included email addresses or environment details.

### Verification
- GitHub Actions run `49094641203` passed all steps (install, type-check, unit tests and build) at commit `55c35afca3c5e0f3da726bf780c33e1a099625cb`.
- GitHub Actions run `49094780626` passed all steps (install, type-check, unit tests and build) at commit `86ffaa48d85927aac250b322adeeb7b26195bf64`.
- GitHub Actions run `49095443175` passed all steps (install, type-check, unit tests and production build) at commit `cb1e63119b4dfa4bf732f45e19a7c803d657f302`, including the workspace model/helper, API bearer verification, README and proposed SQL migration.
- No local interactive/browser testing was performed in this pass.
- CI success is not a substitute for manual CV import, tailoring, autosave and PDF regression checks.

### Confirmed outstanding work / blockers
1. **API quotas:** signed-in AI requests now verify their Supabase access token; anonymous sandbox calls share a five-request-per-hour IP limit. Per-user plan entitlements, persistent quotas and abuse monitoring are still not enforced server-side. These remain public-launch blockers.
2. **Supabase schema/RLS:** the deployed database schema and RLS policies are not available through repository inspection. Do not run migrations or alter existing user records until the live schema, policies and backup are reviewed.
3. **Data architecture:** the current app still stores one `cv_data` and one `tailor_result` on the existing `users` record. The new TypeScript models, conversion helper and additive SQL migration are preparation only; the application is not yet wired to the new tables.
4. **PDF:** export still uses html2canvas + jsPDF screenshot rendering. The text-based paginated document engine is not implemented.
5. **Templates/themes:** the current preview style still combines structure and appearance.
6. **Autosave:** the current debounced update does not yet provide version/conflict protection.
7. **Firebase cleanup:** Firebase dependency/configuration remains in the repository pending a complete import/runtime/deployment trace. Do not remove it based on configuration files alone.
8. **Billing/entitlements:** simulated checkout UI is disabled, but legacy plan and usage logic remains in the app. Replace it with server-enforced entitlements only after the account/database model is verified.

### 2026-12-13 — Text-based PDF renderer foundation

- Added `src/utils/cvPdf.ts`, a selectable-text A4 PDF renderer using jsPDF text primitives rather than rasterizing the preview.
- Added single-column ATS-oriented document flow with wrapped text, page overflow handling, section headings, consistent margins and page numbering.
- Included experience, education, skills, projects, certifications, languages and contact details.
- Replaced the screenshot/html2canvas exporter in `App.tsx`; exports now use the active original or tailored CV data directly.
- Added PDF renderer tests for PDF structure, multi-page output and safe filenames.
- Removed html2canvas from the active export path; dependency cleanup is deferred until a full usage trace.
- Limitations: renderer currently uses jsPDF's built-in Helvetica fonts (no custom font embedding), has one professional single-column layout, and requires visual inspection with representative CVs. Unicode coverage is limited by built-in PDF fonts; multilingual output and typography need a later font-embedding pass.

### Next work package
- Confirm the latest CI run is green.
- Complete a source-level API authentication design that respects the existing guest sandbox.
- Obtain/inspect live Supabase schema and RLS before planning migration SQL.
- Continue safe editor/data-service improvements without changing the deployed database.

### 2026-12-13 — First professional PDF template pair

- Added an explicit PDF layout selector to the export controls, separate from the existing preview appearance selector.
- Implemented **ATS Professional** as a conventional, left-aligned, single-column document with minimal decoration and a clear reading hierarchy.
- Implemented **Executive** as a distinct premium masthead layout with centered identity/contact details, a theme-colored header band and stronger section hierarchy; body content remains selectable text and in conventional section order.
- Both layouts use the same A4 pagination engine and support the full current CV data model.
- Extended PDF tests to cover both layouts, sample one-page output and long-CV pagination.
- The selector currently controls PDF export only; the on-screen HTML preview remains the legacy four-style preview and is not yet a live representation of either PDF layout.
- Both templates still use built-in Helvetica; embedded font coverage, Arabic shaping, advanced section keep-together rules and visual regression checks remain outstanding.

### 2026-12-13 — Live preview aligned with PDF layout

- Added a dedicated document-style preview that follows the selected **ATS Professional** or **Executive** layout rather than the legacy three-column preview.
- The preview now uses the same theme palette selection as PDF export; theme controls appearance while the layout selector controls document structure.
- ATS Professional preview uses a conventional left-aligned masthead and single-column content flow.
- Executive preview uses a centered identity masthead with the selected theme accent, followed by the same single-column content order as its PDF counterpart.
- Aligned visible content details with the PDF renderer, including current-role dates displayed as “Present”, education, skills, projects, certifications and languages.
- The existing legacy CVPreview component is retained in the repository but is no longer used by the main workspace preview.
- Verification still required: CI type-check/build and manual visual comparison of both layouts against generated PDFs at desktop and mobile widths. This is a structural preview alignment, not a pixel-identical PDF renderer; browser pagination and exact line wrapping can differ from jsPDF.

### 2026-12-13 — Professional PDF export milestone: Unicode, Arabic and pagination

- Bundled the Google Fonts **Noto Sans Arabic** variable TrueType font under the SIL Open Font License 1.1; retained the upstream license text in `src/assets/OFL-NotoSansArabic.txt`.
- The font module is dynamically imported only when the CV contains Arabic-script characters, keeping Latin-only PDF generation on the smaller built-in Helvetica path.
- PDF generation is now asynchronous so the font can be registered before rendering.
- Arabic CV text uses the embedded Unicode font, jsPDF Arabic contextual shaping and RTL direction handling. Arabic names, summaries, role titles, metadata, bullet descriptions, skills, projects, certifications and languages are rendered through the RTL-aware text path.
- Unicode-safe filename sanitization now preserves Arabic and other Unicode letters/numbers.
- Long paragraphs are split across pages in bounded line chunks instead of being emitted as one oversized text block past the page footer.
- Added automated coverage for embedded TrueType font resources, ToUnicode maps, Identity-H encoding, Arabic CV input, Unicode text extraction, PDF page rasterization, Unicode filenames and very long paragraph pagination.
- Updated the live HTML preview to use automatic per-element text direction for mixed Arabic/English content.
- Corrected the server's PDF upload parser integration to use the installed `pdf-parse` v2 `PDFParse` class API, including parser cleanup. The prior function-style call was incompatible with the declared v2 dependency and could break PDF imports.
- Updated README capability and limitation statements to reflect the selectable-text PDF engine and its current verification scope.
- Verification: GitHub Actions run #55 passed dependency installation, TypeScript type-check, all unit tests and production build. The Arabic regression test verifies embedded font resources, Unicode mappings, Arabic-script glyph data, PDF text parsing, PNG rasterization and cleanup. Pagination tests cover multi-page CVs and exceptionally long paragraphs.
- Visual limitation: automated PNG rasterization confirms the PDF can be rendered, but no human visual review of the generated Arabic pages has been performed. RTL text extraction order and mixed-direction presentation can vary by PDF reader; manual review in Acrobat/Chrome and with real bilingual CVs remains a release acceptance item. Automated checks do not replace manual visual inspection of Arabic glyph shaping, mixed-direction lines, and multi-page PDF output across desktop/mobile browsers.

### 2026-12-13 — Serialized autosave reliability foundation

- Added a small asynchronous task queue for Supabase CV writes. Writes execute in submission order, so a slower older save cannot complete after a newer save and overwrite it.
- Kept the existing 1.5-second debounce and legacy `users.cv_data` / `users.tailor_result` storage contract unchanged; no live schema or user data migration was attempted.
- Save status is now revision-aware: completion or failure from an older queued save cannot replace the visible status of a newer edit.
- Added unit tests for ordered execution and queue recovery after a failed write, and included them in the standard test command.
- This addresses out-of-order client writes but is not full multi-device optimistic concurrency control. That requires a verified version column/RPC or equivalent server-side compare-and-swap after the live Supabase schema is reviewed.
- The auth bootstrap still contains duplicated initial-session/profile hydration paths and remains a separate Phase 1 task.

### 2026-12-13 — Master Profile and CV Library domain foundation

- Added the `CVWorkspace` aggregate type with a Master Career Profile, independent CV documents and an active-document pointer.
- Added pure workspace operations to create a workspace from legacy CV data, create a new CV from a master snapshot, duplicate, rename, update, switch and delete documents, and update the master profile.
- Document updates deep-copy their CV payload and increment document versions; master-profile updates intentionally do not rewrite existing CV documents. New documents record the source profile version used to create them.
- Added tests for independent data ownership, duplicate isolation, rename validation, active-document selection, deletion and master/document separation.
- Updated the standard test command to include the new workspace test suite.
- This is a tested domain/data foundation only. It is not connected to the React editor, browser storage or Supabase; the current app still reads/writes the legacy `users` row. No SQL was applied and no user data was migrated.
- Next work: implement the CV Library/Master Profile UI, then complete Supabase schema/RLS review, staging migration, legacy backfill, compatibility period, document-aware editor integration and server-side version conflict handling.

### 2026-12-13 — CV Library / Master Profile wired into the app (browser-local, Supabase-free)

Owner direction for this session: set Supabase aside and implement everything possible off the planned documentation. All work stayed on `codex/cv-builder3-professional-foundation-01`; no merge, no push.

#### Files added
- `src/utils/cvWorkspaceStorage.ts` — per-user browser-local workspace persistence (key `cvbuilder3:workspace:<userId>`, guest sandbox uses `guest`). `parseStoredWorkspace` validates CV payloads through `parseCVData`, returns null on corrupt payloads so callers re-migrate, and repairs stale active-document pointers.
- `src/utils/cvWorkspaceSync.ts` — `commitActiveDocument` (mirrors live editor state into the active document only, stamps updatedAt and the tailored snapshot), `extractTailoredCv`, `documentEditorContent`.
- `src/hooks/useCvWorkspace.ts` — loads the persisted workspace for the current identity (user id or guest), migrates legacy `cv_data` once into a workspace, and persists every change.
- `src/components/CVLibrary.tsx` — Master Profile source-of-truth card (version/roles/skills/updated) plus a document grid with Open, Duplicate, Rename and Delete.
- `src/utils/cvWorkspaceStorage.test.ts`, `src/utils/cvWorkspaceSync.test.ts` — round-trip, corruption fallback, stale-pointer repair, per-user scoping, migration/reload, commit isolation, tailored-snapshot preference; both wired into `npm test`.

#### Files changed
- `src/supabase.ts` — the client no longer crashes at import when env vars are missing; it warns and exports `supabaseConfigured` so every cloud path can be gated.
- `src/App.tsx` —
  - Auth bootstrap consolidated to a single hydration path (`onAuthStateChange` + `getSession` INITIAL_SESSION) instead of the duplicated inline blocks (Phase 1 item), gated on `supabaseConfigured`.
  - Autosave skips cloud writes when Supabase is unconfigured (status stays idle); the legacy 1.5 s debounce + serial queue + `users.cv_data` / `users.tailor_result` contract is unchanged when configured.
  - New “CV Library” tab renders `CVLibrary`; handlers open / create-from-master / duplicate / rename / delete documents; opening a document restores its own content, clears tailor state and follows the document's PDF layout.
  - Master Profile edit mode reuses the editor form behind a banner (Save Master / Cancel) committing through `updateWorkspaceMasterProfile`; existing documents are never rewritten.
  - Debounced (800 ms) mirror of editor keystrokes into the active workspace document without document-version churn.
- `package.json` — added missing `@types/react` / `@types/react-dom` devDependencies; extended the test command.

#### Verification (actually executed)
- `npm test`: 35 tests, 35 pass, 0 fail (includes the 2 new suites).
- `npm run build`: succeeds; the new library code is present in the emitted bundle (`tab-cv-library` found in `dist/assets/index-*.js`).
- Live browser smoke test against the running dev server (guest sandbox): CV Library tab renders the migrated legacy document; “New CV From Master” created an independent active document (“Test Engineer CV”) and switched the editor to it; library then showed both documents with correct ACTIVE state persisted under `cvbuilder3:workspace:guest`; “Edit Master Profile” showed the banner, Save Master bumped master to v2 while documents stayed at v1; a full page reload restored the workspace from localStorage. The smoke-test workspace was cleared from localStorage afterwards.

#### Known issues / limitations
- `npx tsc --noEmit` crashes with a TypeScript 5.8.3 internal error (`getConstructorDefinedThisAssignmentTypes`). Verified pre-existing: the same crash occurs on the untouched baseline commit via `git stash`, so it is not introduced by this work; CI's type-check step is expected to fail identically until the toolchain issue is addressed (likely a Vite-plugin-generated virtual file). Vite's build itself completed without errors.
- Workspace storage is browser-local only (deliberate pre-Supabase state): no cross-device sync for signed-in users; guest data dies with browser storage.
- Rename/create use `window.prompt`; inline forms are a follow-up.
- Import/tailor/preview/PDF export still operate on the shared editor state, which the library keeps in sync with the active document, but are not yet document-scoped end-to-end.
- Supabase remains unconfigured by owner decision; the proposed additive migration is still not applied anywhere, and the Phase 0 schema/RLS inspection is still pending before any server-side workspace persistence.

#### Next work candidates (Supabase-free)
- Document-scoped export paths (print/PDF filenames from document title).
- Inline rename/create forms.
- Archive/restore for documents.
- CI investigation of the tsc 5.8.3 crash (toolchain pin).

### December 13, 2026 - Guest-Smoke-Verified Fixes: Editor Mirror + Export Filename

**Fix - Editor keystrokes not mirroring (found by live smoke test):** `scheduleWorkspaceDocSync` was gating on `currentUserId`, which is `null` in guest mode, so editor edits to an active workspace document were never persisted locally. The gate now mirrors the autosave rule: no sync while signed in but Supabase is unconfigured; guest mode syncs to the local `guest` workspace.

**Fix - Document-aware PDF export filename:** `handleDownloadPDF` now prefers the active document's title (via `sanitizePdfFilename`) and falls back to the candidate's full name, so exports from a multi-CV library produce distinguishable files (`Company_A_Chosen_Job_CV.pdf`-style rather than every file named after the person). Master-edit exports keep name-based filenames. `Print` remains title-based via `document.title`.

**Verification:** `npm test` -> 35 tests, 35 pass, 0 fail. `npm run build` succeeded. Live guest-mode smoke tests on the local dev server confirmed: typing in the editor bumps the active document to v2 in `localStorage` (`cvbuilder3:workspace:guest`) while the master stays v1; library reload restores documents after a full page reload; the library panel renders correctly after the fix. Test localStorage keys were cleared after each test run.

### December 13, 2026 - Inline Create-From-Master Form

**Change:** The CV Library's "+ New CV From Master" button now toggles an inline form (title + optional target role, Enter to submit, Escape to cancel, inline validation error for empty titles) instead of chained `window.prompt` dialogs. `App.tsx`'s `handleCreateFromMaster(title, targetRole)` receives the values from `CVLibrary` directly; `window.prompt` is gone from the codebase. `window.confirm` remains for delete confirmation.

**Verification:** `npm test` -> 35 tests, 35 pass, 0 fail; `npm run build` succeeded. Guest-mode browser smoke: form opens, empty submit shows "A title is required.", filled submit creates "Company B Role CV" with targetRole "Lead Engineer", sets it active in `cvbuilder3:workspace:guest`, closes the form, and switches to the editor. Test localStorage cleared after the run.

**tsc `Debug Failure` status update:** The intermittent `tsc --noEmit` internal crash is nondeterministic on this machine — repeated identical invocations of the same commit alternate between the crash and a clean exit 0 (server.ts A/B experiments: 15/15 no-crash runs on identical code). The suspected trigger is the `server.ts` DOMMatrix polyfill class + `declare global` augmentation (`getConstructorDefinedThisAssignmentTypes` assertion path), but no deterministic reproduction was found. The repo's code type-checks cleanly when tsc does not crash (0 `error TS` output). No code change was made for it; flagged for the owner as an environment/TypeScript-5.8.3 flakiness issue (candidates: pin/upgrade TypeScript, or move the DOMMatrix polyfill into its own `.d.ts` + separate file).

### December 13, 2026 - Document-Scoped PDF Template & Theme (strategy item: "export paths fully use the selected document")

**Change:** The PDF layout (`templateId`) and visual theme (`previewStyle` -> `themeId`) are now per-document state instead of app-global-only.
- `commitActiveDocument` accepts an optional `{ previewStyle, templateId }` and stamps both onto the active document (style-only changes bump `version`; no-ops return the identical workspace).
- Theme vocabulary bridging: the editor's `TemplateStyle` (classic/modern/tech/creative) and the workspace `CVThemeId` (classic/modern/charcoal) only partially overlap. `sharedThemeFrom` maps non-shared editor styles to `"classic"` on save; `documentThemeStyle` maps unrenderable stored themes (e.g. `charcoal`) to `"modern"` on load.
- App wiring: the debounced editor mirror now passes live styles; opening, creating and re-opening (after delete) a document restore that document's `pdfTemplate` + `previewStyle`; the mirror effect re-runs on style changes so switching theme/layout persists into the active document.
- Since the editor state itself is now document-scoped, Print (`document.title`) and PDF export (data + `pdfTemplate` + `previewStyle`) fully follow the selected document — closing the strategy doc's remaining-work item for the editor/export paths.

**Verification:** `npm test` -> 38 tests, 38 pass, 0 fail (3 new unit tests: style commit + version bump + idempotence, tech->classic fallback, charcoal->modern fallback). `npm run build` succeeded. Browser smoke (guest): creating "Theme Test Doc" and clicking the classic theme pill persisted `themeId: classic` on that doc only (other doc stayed `modern`); opening the other doc restored the active theme button to `template-btn-modern`. Test localStorage cleared afterwards.

**Known limitation:** The theme pill vocabulary mismatch (workspace stores `charcoal`, editor renders `tech`/`creative`) is bridged by fallback mapping rather than a unified theme list; unifying the two vocabularies is future UI work.

### December 13, 2026 - Browser-Local Monthly Usage Counter (guest quota, Supabase-free)

**Change:** New `src/utils/usageLimits.ts` owns plan quotas (`PLAN_LIMITS`: free 5 / pro 30 / unlimited 100) and a browser-local monthly counter in `localStorage` (`cvbuilder3:usage:<YYYY-MM>`, UTC month key so counts reset monthly like the cloud `monthly_usage` column). App wiring:
- `getLimitForPlan` now reads `PLAN_LIMITS` (single source; the inline copy was removed).
- `incrementUsage` works without a Supabase user/client: guests and unconfigured builds increment the local counter; configured registered users keep the cloud write.
- Guest tailoring now counts against the free quota (`handleTailorSuccess` no longer skips `incrementUsage` for guests); `handleBeforeTailor` blocks at the limit and shows the register modal for guests, billing modal for registered users.
- Hydration: unconfigured builds and signed-out sessions load the local counter into `monthlyUsage`; the guest header badge shows `used / limit`; mock plan upgrade resets the local counter.

**Verification:** `npm test` -> 43 tests, 43 pass, 0 fail (5 new `usageLimits` tests: limit ordering, strict quota boundary, UTC month key, corrupt-value tolerance, per-month isolation; test file added to the npm test script). `npm run build` succeeded. Browser smoke (guest): seeded `2026-12` count 5 -> header shows "Sandbox Guest Mode 5 / 5" and PDF download shows the "Registration Required" modal; seeded 2 -> badge "2 / 5". Test localStorage cleared afterwards.

**Limitation:** The guest counter is per-browser localStorage (like the workspace store) and is bypassable by clearing storage — acceptable for a pre-auth sandbox; real enforcement lands with the Supabase phase.

### December 13, 2026 - Document Archive / Restore (strategy item: "Add archive/restore")

**Change:** CV documents are now soft-archivable instead of delete-or-keep only.
- `CVDocument` gained optional `archivedAt: string | null` (types + storage parser; stored payloads keep live docs byte-minimal — `archivedAt` is only present when set; parse ignores an active pointer that references an archived doc and re-picks the first live document).
- `archiveWorkspaceDocument` stamps `archivedAt`, clears `activeDocumentId` when the active doc is archived; `restoreWorkspaceDocument` clears the stamp without bumping `version`. Both are idempotent no-ops for already-correct state and throw for unknown ids.
- CVLibrary splits the grid into active cards and a collapsible "Archived (n)" section with Archive/Restore buttons; archived cards keep Rename/Delete but not Open/Duplicate.
- App handlers `handleArchiveDocument` (switches to library view if nothing active) and `handleRestoreDocument` wired through `CVLibrary` props.

**Verification:** `npm test` -> 45 tests, 45 pass, 0 fail (2 new archive/restore unit tests, incl. active-pointer clearing and version-stable restore). `npm run build` succeeded. Browser smoke (guest): creating "To Archive Doc" then clicking its Archive button moved it to the "Archived" section (`activeDocumentId` -> null, `archivedAt` set in localStorage); toggling the section and clicking Restore returned it to the main grid with the flag cleared and section hidden. Test localStorage cleared afterwards.

**Note:** `DEVELOPMENT_STRATEGY.md` checklist item "archive/restore" now implemented (section-level visibility/order remains future work).
