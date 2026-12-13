-- CV Builder 3: Master Career Profile and independent CV documents.
-- This migration is additive. It does not alter or delete the legacy public.users row.
-- Review against the live Supabase schema and backup before applying to production.

create table if not exists public.career_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Master Career Profile',
  profile_data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(profile_data) = 'object'),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint career_profiles_one_master_per_user unique (user_id),
  constraint career_profiles_id_user_unique unique (id, user_id)
);

create table if not exists public.cv_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null,
  title text not null default 'My CV',
  target_role text not null default '',
  cv_data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(cv_data) = 'object'),
  template_id text not null default 'ats-professional'
    check (template_id in ('ats-professional', 'executive')),
  theme_id text not null default 'classic'
    check (theme_id in ('classic', 'modern', 'charcoal')),
  source_profile_version integer not null default 1
    check (source_profile_version >= 1),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cv_documents_profile_owner_fk
    foreign key (profile_id, user_id)
    references public.career_profiles (id, user_id)
    on delete cascade
);

create index if not exists cv_documents_user_updated_idx
  on public.cv_documents (user_id, updated_at desc);

create index if not exists cv_documents_profile_idx
  on public.cv_documents (profile_id);

alter table public.career_profiles enable row level security;
alter table public.cv_documents enable row level security;

-- Only authenticated users may access these tables; RLS still limits rows to owners.
revoke all on table public.career_profiles, public.cv_documents from anon;
grant select, insert, update, delete on table public.career_profiles, public.cv_documents to authenticated;
grant all on table public.career_profiles, public.cv_documents to service_role;

drop policy if exists "career_profiles_select_own" on public.career_profiles;
create policy "career_profiles_select_own"
  on public.career_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "career_profiles_insert_own" on public.career_profiles;
create policy "career_profiles_insert_own"
  on public.career_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "career_profiles_update_own" on public.career_profiles;
create policy "career_profiles_update_own"
  on public.career_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "career_profiles_delete_own" on public.career_profiles;
create policy "career_profiles_delete_own"
  on public.career_profiles for delete
  using (auth.uid() = user_id);

drop policy if exists "cv_documents_select_own" on public.cv_documents;
create policy "cv_documents_select_own"
  on public.cv_documents for select
  using (auth.uid() = user_id);

drop policy if exists "cv_documents_insert_own" on public.cv_documents;
create policy "cv_documents_insert_own"
  on public.cv_documents for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.career_profiles profile
      where profile.id = cv_documents.profile_id
        and profile.user_id = cv_documents.user_id
        and profile.user_id = auth.uid()
    )
  );

drop policy if exists "cv_documents_update_own" on public.cv_documents;
create policy "cv_documents_update_own"
  on public.cv_documents for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.career_profiles profile
      where profile.id = cv_documents.profile_id
        and profile.user_id = cv_documents.user_id
        and profile.user_id = auth.uid()
    )
  );

drop policy if exists "cv_documents_delete_own" on public.cv_documents;
create policy "cv_documents_delete_own"
  on public.cv_documents for delete
  using (auth.uid() = user_id);
