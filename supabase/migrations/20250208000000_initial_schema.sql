-- JobTracker MVP: profiles and applications tables
-- Run this in Supabase SQL Editor or via `supabase db push`
-- If you use Supabase Auth, uncomment the auth.users reference in profiles and drop the standalone version.

-- Profiles: one per user (id can reference auth.users when Auth is enabled)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- To link to Supabase Auth later: alter table public.profiles drop constraint profiles_pkey; alter table public.profiles add primary key (id); alter table public.profiles add constraint fk_auth foreign key (id) references auth.users(id) on delete cascade;

-- Applications: job application records parsed from inbound email
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company text,
  job_title text,
  industry text,
  raw_body text,
  created_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_applications_user_id on public.applications(user_id);
create index if not exists idx_applications_created_at on public.applications(created_at desc);
create index if not exists idx_profiles_email on public.profiles(email);

-- RLS (optional: enable when using Supabase Auth)
-- alter table public.profiles enable row level security;
-- alter table public.applications enable row level security;

comment on table public.profiles is 'User profiles; id matches auth.users for Supabase Auth';
comment on table public.applications is 'Job applications parsed from inbound email via Postmark webhook';
