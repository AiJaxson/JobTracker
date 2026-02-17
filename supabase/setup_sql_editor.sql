-- =============================================================================
-- JobTracker MVP – Run this in Supabase SQL Editor
-- Step-by-step: See SETUP_SQL_EDITOR.md (or follow the numbered steps below)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- STEP 1: Create tables (profiles + applications)
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company text,
  job_title text,
  industry text,
  raw_body text,
  created_at timestamptz not null default now()
);

create index if not exists idx_applications_user_id on public.applications(user_id);
create index if not exists idx_applications_created_at on public.applications(created_at desc);
create index if not exists idx_profiles_email on public.profiles(email);

-- -----------------------------------------------------------------------------
-- STEP 2: Add bjksn7@gmail.com as an allowed sender (profile)
-- -----------------------------------------------------------------------------

insert into public.profiles (email, full_name)
values ('bjksn7@gmail.com', 'JobTracker User')
on conflict (email) do update set
  full_name = excluded.full_name,
  updated_at = now();

-- Optional: Add more users later with:
-- insert into public.profiles (email, full_name) values ('other@example.com', 'Name') on conflict (email) do nothing;
