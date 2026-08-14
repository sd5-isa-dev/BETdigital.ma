-- ============================================================================
-- BETdigital — Client portal
-- Adds: client-facing phase tracking, technician assignment, external client
-- accounts linked to specific projects (not full workspace members), a chat
-- thread per project, and a visibility flag so team members choose which
-- documents/plans a client is allowed to see.
-- ============================================================================

create type public.project_phase as enum ('submitted', 'quote', 'production', 'review', 'delivered');

alter table public.projects
  add column phase public.project_phase not null default 'submitted',
  add column assigned_technician_id uuid references public.workspace_members (id) on delete set null,
  add column client_notes text;

create index projects_assigned_technician_id_idx on public.projects (assigned_technician_id);

-- ----------------------------------------------------------------------------
-- project_clients — links an external client's auth account to the specific
-- project(s) they submitted. A client is NOT a workspace_member: they only
-- ever see the project(s) listed here, never the internal workspace roster,
-- tasks, or non-shared documents.
-- ----------------------------------------------------------------------------
create table public.project_clients (
  project_id uuid not null references public.projects (id) on delete cascade,
  client_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, client_user_id)
);

create index project_clients_client_user_id_idx on public.project_clients (client_user_id);

-- ----------------------------------------------------------------------------
-- project_messages — the chat thread between a client and their assigned
-- technician (also visible to workspace admins).
-- ----------------------------------------------------------------------------
create table public.project_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  sender_role text not null check (sender_role in ('client', 'team')),
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create index project_messages_project_id_idx on public.project_messages (project_id, created_at);

-- ----------------------------------------------------------------------------
-- Deliverable visibility — off by default. A team member explicitly marks a
-- document/plan as ready to share before a client can ever see it.
-- ----------------------------------------------------------------------------
alter table public.documents add column visible_to_client boolean not null default false;
alter table public.plans add column visible_to_client boolean not null default false;
