# CV Builder 3 — Professional Product Development Strategy

**Status:** Active development plan  
**Audience:** Public  
**Differentiation:** Professional CV quality and trustworthy AI assistance  
**Approach:** Evolve the existing application; do not replace its stack  
**Repository:** https://github.com/leeblaab/cv-builder3  
**Working branch:** `codex/cv-builder3-professional-foundation-01`  
**Baseline commit:** `987016955d7aca686cafafe08eea0a1f86ff88e3`

## Product direction

Build CV Builder 3 into a professional CV creation and career application platform. Its primary promise is to help candidates create credible, role-targeted CVs from their real experience and export recruiter-friendly documents.

The product should compete on:
1. Professional document quality and reliable PDF output.
2. Evidence-based AI tailoring that does not invent candidate facts.
3. One reusable Master Career Profile supporting multiple independent CVs.
4. Transparent job-description alignment and career insights.

## Product areas

1. **Career Dashboard** — career profile, CV library and later job applications.
2. **Master Career Profile** — complete factual career history, education, skills, projects, achievements, certifications, publications, awards, training and custom sections.
3. **CV Studio** — multiple independent CV documents, editor, section visibility/order, templates and themes.
4. **AI Career Assistant** — import, job-description analysis, evidence mapping, controlled rewriting, review and factual validation.
5. **Application Tracker** — future vacancy, application, interview and status tracking.

These are connected areas of one application, not separate products.

## Architectural direction

Retain the current React + TypeScript frontend, Express + TypeScript backend, Supabase authentication/storage and Gemini integration unless repository evidence demonstrates a specific reason to change them.

Separate responsibilities incrementally:
- Career profile and CV document data services.
- CV editor and library features.
- AI services and server-side validation.
- Document rendering, pagination and export.
- Authentication, storage, authorization and entitlements.

Do not perform a big-bang rewrite. Refactor only where it improves security, data integrity, document reliability, maintainability or user experience.

## Proposed data model

Use structured JSONB for profile/document content initially, with relational ownership and metadata:

- `career_profiles`: `id`, `user_id`, `profile_data`, `version`, timestamps.
- `cv_documents`: `id`, `user_id`, `profile_id`, `title`, `cv_data`, `target_role`, `template_id`, `theme_id`, `version`, timestamps.
- `cv_applications` (later): `id`, `user_id`, `document_id`, company, job title, status and dates.

The Master Career Profile is the factual source of truth. Each CV document is an independent editable snapshot. Editing a tailored CV must not silently mutate the Master Profile or another CV.

### Migration safety

Do not remove or overwrite legacy `users.cv_data` or `users.tailor_result` until:
1. The live schema and RLS policies are inspected.
2. Existing records are backed up.
3. New tables and ownership policies are created and tested.
4. Existing data is migrated and compared.
5. The application has switched to the new services and rollback is understood.

The repository does not establish the deployed Supabase schema or policies. SQL migration work is blocked until the live schema/policy review is available.

## Templates and themes

Keep these concepts independent:
- **Templates** define document structure: columns, section order, header, sidebar and hierarchy.
- **Themes** define appearance: fonts, colors, sizes, spacing, borders and accents.

Start with two polished templates: ATS Professional (single column) and Executive. Add more only after quality and pagination tests pass.

## AI workflow

Replace the single-step tailoring experience incrementally with:
1. Job description analysis.
2. Candidate evidence mapping.
3. Gap analysis (including transferable evidence and missing information).
4. Controlled rewriting based only on supplied facts.
5. Per-change accept/reject/edit review.
6. Final validation of employers, titles, dates, qualifications, metrics and factual claims.

Describe keyword results as job-description alignment, not as a prediction of ATS acceptance or shortlisting. Never invent achievements, credentials, employers, dates or numerical outcomes.

## Document engine

Replace screenshot-based PDF export with a text-based, searchable and selectable document renderer. Evaluate viable rendering approaches against real multi-page tests before choosing one.

Requirements:
- A4 page geometry and predictable margins.
- Searchable/selectable text.
- Font embedding where licensing permits.
- Controlled page and section breaks.
- No clipped content or orphan headings.
- Stable multi-page output and print consistency.

Test at minimum: one-page, two-page, three-to-four-page, academic/publication-heavy and dense technical CVs. Validate PDFs using text extraction as well as visual inspection.

## Security and public launch requirements

Before public launch:
- Verify RLS and ownership policies for every user-owned table.
- Enforce subscription entitlements and AI quotas on the server.
- Authenticate and validate AI API requests.
- Validate imported and generated CV data at runtime.
- Validate upload type, size and content.
- Prevent autosave race conditions and lost updates.
- Remove sensitive debug logging.
- Provide account deletion and data export.
- Publish clear privacy, retention and AI data-handling policies.

Billing is deferred until the core product is validated. Any future payment flow must use a real provider and verified server-side webhooks; client-side plan changes are not authorization.

## Roadmap and release gates

### Phase 0 — Baseline and safety
- Confirm build/runtime/deployment configuration.
- Inspect active Supabase schema and RLS.
- Trace Firebase usage before removing any dependency/config.
- Establish baseline tests and migration/backup strategy.
- Document existing data and compatibility constraints.

**Gate:** architecture and data ownership are verified; safe changes can be made without risking user data.

### Phase 1 — Professional foundation
- Consolidate auth/session/profile loading.
- Improve save reliability and error handling.
- Add shared runtime validation at import/API boundaries.
- Correct misleading or unverified product claims.
- Add basic regression tests.

**Gate:** users can create, save, reopen and recover their current CV reliably.

### Phase 2 — Master Profile and CV library
- Introduce Master Career Profile.
- Migrate existing CV data safely.
- Add multiple independent CV documents.
- Add duplicate, rename, archive and delete.
- Add section IDs, visibility and ordering.

**Gate:** one profile can produce multiple independent CV versions without data leakage between them.

### Phase 3 — CV Studio and template/theme separation
- Improve editor and live preview.
- Add structured achievements and custom sections.
- Separate template layout from theme styling.
- Polish ATS Professional and Executive templates.

**Gate:** users can produce and manage professional, role-specific CVs.

### Phase 4 — Professional document engine
- Implement text-based PDF generation.
- Add pagination and page-break rules.
- Validate searchable text and visual consistency.

**Gate:** all representative CV test profiles export cleanly.

### Phase 5 — Evidence-based AI
- Implement staged analysis, evidence mapping and controlled rewriting.
- Add change review and factual validation.
- Provide transparent alignment reporting.

**Gate:** test cases show no unsupported factual claims in accepted AI output.

### Phase 6 — Career platform and public monetization
- Add application tracking, cover letters and interview preparation.
- Add real subscriptions, server-side entitlements and monitoring.
- Complete public launch, support and privacy workflows.

**Gate:** core CV product is stable, secure and validated before monetization expansion.

## Delivery governance

- All work happens on a dedicated feature branch.
- Never commit directly to `main`.
- Do not merge; repository owner retains merge authority.
- Use small, logically grouped commits.
- Preserve working functionality and existing user data.
- Do not perform destructive migrations without explicit review.
- Report files changed, rationale, tests actually run, limitations and screenshots for significant UI changes.
- Never claim tests passed unless they were executed.

## First implementation work package

Start with Phase 0 and safe, reversible Phase 1 improvements. Do not create or apply database migrations until the live Supabase schema and RLS policies are inspected. Do not remove Firebase until all imports, runtime usage and deployment dependencies have been traced.

## Phase 2 progress — Master Profile and CV Library

### Completed in repository (application-independent foundation)
- [x] Typed `CVWorkspace` aggregate: one Master Career Profile, CV documents and an active-document pointer.
- [x] Convert legacy single-CV data into independent master-profile and initial-document snapshots.
- [x] Create a new CV document from the current Master Profile snapshot.
- [x] Duplicate a document with deep-copied CV content and a new identity.
- [x] Rename a document with title validation and version increment.
- [x] Update one document without mutating siblings or the Master Profile.
- [x] Update the Master Profile without silently overwriting existing CV documents.
- [x] Switch and delete documents while maintaining a valid active-document pointer.
- [x] Unit tests for lifecycle operations, isolation, validation and deletion behavior.

### Completed in repository (browser-local workspace integration — Supabase-free)
- [x] `cvWorkspaceStorage`: per-user browser-local persistence (`cvbuilder3:workspace:<userId>`, guest sandbox uses `guest`), with a parsing layer that validates CV payloads through `parseCVData`, tolerates corrupt payloads and repairs stale active-document pointers.
- [x] `cvWorkspaceSync`: `commitActiveDocument` mirrors live editor state into the active document only, `extractTailoredCv` and `documentEditorContent` keep tailored snapshots and editor content consistent per document.
- [x] `useCvWorkspace` hook: loads the persisted workspace for the current identity (signed-in id or guest), migrates legacy `cv_data` once, and persists every change.
- [x] `CVLibrary` React panel: Master Profile source-of-truth card (version, roles, skills, updated date) and document grid with Open, Duplicate, Rename and Delete.
- [x] App shell wiring: CV Library tab, open/create-from-master/duplicate/rename/delete handlers, and a dedicated Master Profile edit banner (Save Master / Cancel) that commits through `updateWorkspaceMasterProfile` without touching existing documents.
- [x] Debounced keystroke-level mirroring of editor edits into the active workspace document without version churn.
- [x] Editor header shows the active document title; opening a document restores its own content, tailor state is cleared and the PDF layout follows the document.
- [x] Auth bootstrap consolidated to a single hydration path (`onAuthStateChange` + `getSession` INITIAL_SESSION) — a Phase 1 item — and the whole cloud path is now gated on `supabaseConfigured` so the app runs fully without Supabase env vars (Phase 0 preflight was skipped by owner decision; schema/RLS review stays mandatory before any schema work).
- [x] Autosave skips cloud writes when Supabase is unconfigured; the legacy `users.cv_data` / `users.tailor_result` contract is untouched when it is configured.
- [x] Unit tests for storage parsing/persistence and sync helpers wired into `npm test` (35 tests, all passing locally).
- [x] Manual browser smoke test in the guest sandbox: library renders the migrated legacy document, create-from-master produces an independent active document, master edit bumps master version only, and a full page reload restores the workspace from localStorage.

### Remaining Phase 2 work (not yet implemented)
- [ ] Connect workspace reads/writes to Supabase only after live schema and policy review.
- [ ] Apply the proposed additive migration to staging; validate ownership and relational constraints.
- [ ] Backfill existing accounts from `users.cv_data` into one Master Profile and one initial CV document; compare source and destination payloads.
- [ ] Preserve `users.cv_data` and `users.tailor_result` through a compatibility and rollback period.
- [x] Switch import, tailoring, preview, print and PDF export fully to the selected document (editor state is now document-scoped, incl. per-document PDF layout and theme; see IMPLEMENTATION_LOG Dec 13).
- [ ] Add server-side optimistic concurrency and conflict resolution for multi-device edits.
- [ ] Add account-scoped integration and browser tests for create, switch, duplicate, rename, delete, reopen and concurrent edits.
- [x] Add archive/restore (done; section-level visibility/order remains future work).
- [x] Replace the prompt-based rename/create inputs with inline forms/modals.
- [x] Guest/free quota without Supabase: browser-local monthly usage counter (`cvbuilder3:usage:<YYYY-MM>`) enforces plan limits (see IMPLEMENTATION_LOG Dec 13).
- [ ] Workspace storage is browser-local only: work does not currently follow a signed-in user across devices, and guest data is cleared when browser storage is cleared. This is a deliberate pre-Supabase staging state, not multi-device sync.

**Current boundary:** the workspace aggregate, its pure operations, browser-local persistence and the React library/editor integration are complete and tested. The app runs without any Supabase environment (cloud auth/sync disabled cleanly). No SQL has been applied and no server data was migrated; the legacy `users.cv_data` / `users.tailor_result` autosave contract remains in force when Supabase is configured.
