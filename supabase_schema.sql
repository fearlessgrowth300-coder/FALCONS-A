-- ============================================================================
-- Falcons Builder — Supabase schema. Run once in your project's SQL editor.
-- The app talks to these via the service-role key (server-side), so RLS here
-- mainly protects any client using the anon key.
-- ============================================================================

create table if not exists projects (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null,
  name           text not null default 'Untitled site',
  prompt         text not null default '',
  spec           jsonb,
  published      boolean not null default false,
  published_slug text unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists versions (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  html       text not null,
  spec       jsonb,
  message    text,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  role       text not null check (role in ('user','assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_projects_user on projects(user_id);
create index if not exists idx_versions_project on versions(project_id);
create index if not exists idx_messages_project on messages(project_id);

-- Row-Level Security
alter table projects enable row level security;
alter table versions enable row level security;
alter table messages enable row level security;

-- Owners can do anything with their own projects.
drop policy if exists projects_owner on projects;
create policy projects_owner on projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Published projects are publicly readable (for the /p/<slug> live site).
drop policy if exists projects_public_read on projects;
create policy projects_public_read on projects
  for select using (published = true);

-- Versions/messages readable + writable by the project's owner.
drop policy if exists versions_owner on versions;
create policy versions_owner on versions
  for all using (exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid()));

drop policy if exists versions_public_read on versions;
create policy versions_public_read on versions
  for select using (exists (select 1 from projects p where p.id = project_id and p.published = true));

drop policy if exists messages_owner on messages;
create policy messages_owner on messages
  for all using (exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid()));
