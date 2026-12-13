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

## Required live Supabase evidence before implementation

Do not apply the proposed migration until the repository owner supplies a schema-only export from the exact linked project and the following checks have been reviewed.

### 1. Schema and migration history

From the project directory, with the Supabase CLI linked to the intended project:

```bash
supabase db dump --linked --schema public -f supabase-public-schema.sql
supabase migration list --linked
```

Share the generated schema file and migration-list output. Do not share `.env` files, database passwords, access tokens, service-role keys or production data. Confirm the CLI is linked to the intended staging/production project before running either command.

### 2. RLS policy inventory

Run this read-only query in the Supabase SQL Editor and export the result:

```sql
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

### 3. Table grants inventory

Run this read-only query and export the result:

```sql
select grantee, table_schema, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
order by table_name, grantee, privilege_type;
```

### 4. Auth key and existing-user relationship

Confirm the actual type of the legacy `public.users.id` column and whether it references `auth.users.id`. The proposed migration must use the exact compatible type and ownership relationship; do not assume UUID or change the legacy table based on the proposal alone.

### 5. Staging and rollout gates

- [ ] Confirm the target Supabase project and its migration history.
- [ ] Capture a restorable backup and verify the restore procedure.
- [ ] Review the actual legacy `users` schema, constraints, indexes, triggers, grants and RLS policies.
- [ ] Review the proposed new-table constraints, foreign keys and owner policies against the real schema.
- [ ] Apply only to staging first; test owner and cross-owner SELECT/INSERT/UPDATE/DELETE, including invalid profile/document relationships.
- [ ] Backfill a controlled test account and compare both JSON payloads against the legacy source.
- [ ] Test rollback and confirm legacy data remains unchanged.
- [ ] Obtain explicit approval before production migration or legacy-data backfill.

**Current status:** no live Supabase schema export, policy/grant inventory or migration-history output has been reviewed. The proposed migration remains unapplied; the application remains on the legacy storage model.
