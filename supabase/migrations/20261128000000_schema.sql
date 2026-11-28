-- NCAA Bracket Challenge 2026 schema.
-- Row level security is on. Brackets have no policies: the app reads and writes them
-- only through the secret-checked app_* functions in the next migration.

create table if not exists public.brackets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  picks jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One bracket per email, and no two brackets with the same name.
create unique index if not exists brackets_email_key on public.brackets (lower(email));
create unique index if not exists brackets_name_key on public.brackets (lower(name));

create table if not exists public.games (
  id int primary key,             -- 1..7, matching lib/tournament.ts
  status text not null default 'pre' check (status in ('pre','live','final')),
  scores jsonb not null default '{}'::jsonb,  -- { "UCLA": 12, "CUI": 7 }
  winner text,
  manual boolean not null default false,      -- true = entered by an admin; auto sync won't overwrite
  updated_at timestamptz not null default now()
);
insert into public.games (id) select generate_series(1,7) on conflict do nothing;

create table if not exists public.sync_state (
  id int primary key default 1 check (id = 1),
  last_attempt timestamptz,
  last_success timestamptz,
  last_error text
);
insert into public.sync_state (id) values (1) on conflict do nothing;

alter table public.brackets enable row level security;
alter table public.games enable row level security;
alter table public.sync_state enable row level security;
