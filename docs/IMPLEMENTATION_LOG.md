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
- A newer workflow run was triggered for the subsequent foundation changes; its result must be checked before treating the latest head as verified.
- No local interactive/browser testing was performed in this pass.
- CI success is not a substitute for manual CV import, tailoring, autosave and PDF regression checks.

### Confirmed outstanding work / blockers
1. **API authentication:** the current Express AI endpoints are not yet protected by Supabase bearer-token verification. The existing IP rate limiter is not sufficient for a public paid AI service. Preserve a deliberate guest-mode policy, but enforce authenticated user identity and server-side quotas for registered accounts before public launch.
2. **Supabase schema/RLS:** the deployed database schema and RLS policies are not available through repository inspection. Do not run migrations or alter existing user records until the live schema, policies and backup are reviewed.
3. **Data architecture:** the current app still stores one `cv_data` and one `tailor_result` on the existing `users` record. Master Career Profile and independent CV documents are not implemented yet.
4. **PDF:** export still uses html2canvas + jsPDF screenshot rendering. The text-based paginated document engine is not implemented.
5. **Templates/themes:** the current preview style still combines structure and appearance.
6. **Autosave:** the current debounced update does not yet provide version/conflict protection.
7. **Firebase cleanup:** Firebase dependency/configuration remains in the repository pending a complete import/runtime/deployment trace. Do not remove it based on configuration files alone.
8. **Billing/entitlements:** simulated checkout UI is disabled, but legacy plan and usage logic remains in the app. Replace it with server-enforced entitlements only after the account/database model is verified.

### Next work package
- Confirm the latest CI run is green.
- Complete a source-level API authentication design that respects the existing guest sandbox.
- Obtain/inspect live Supabase schema and RLS before planning migration SQL.
- Continue safe editor/data-service improvements without changing the deployed database.
