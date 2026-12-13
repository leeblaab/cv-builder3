# Supabase migrations

## 202612130001 — Career profiles and CV documents

This migration introduces two new user-owned tables:

- public.career_profiles — one Master Career Profile per authenticated user.
- public.cv_documents — independently editable CV documents linked to the owner's Master Profile.

It is additive. It does not alter or delete the existing public.users record or its cv_data/tailor_result fields.

### Important: not applied

The migration is committed as a proposed schema artifact only. It has **not** been applied to the connected or production Supabase project. Before applying it:

1. Export/backup the current database.
2. Inspect the live public.users definition, constraints, grants and RLS policies.
3. Confirm the Supabase Auth user ID type and project migration history.
4. Apply the migration to a staging project first.
5. Test cross-user SELECT, INSERT, UPDATE and DELETE attempts for both tables.
6. Confirm a user's CV document cannot reference another user's career profile.
7. Only then plan the legacy users.cv_data migration.

### Intended legacy conversion

For each existing account:
1. Create one career_profiles row using the legacy users.cv_data as profile_data.
2. Create one cv_documents row linked to that profile, copying the same CV into cv_data.
3. Compare the two new JSON payloads to the source legacy CV.
4. Keep users.cv_data and users.tailor_result unchanged until the new application path has been verified and a rollback plan exists.

The TypeScript helper at src/utils/cvWorkspaceMigration.ts performs only the in-memory conversion and intentionally does not access Supabase.
