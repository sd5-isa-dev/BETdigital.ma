-- ============================================================================
-- BETdigital — Core schema
-- Multi-tenant workspace model: every business table carries a workspace_id
-- and is isolated with Row Level Security (see 0002_functions_and_rls.sql).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type public.member_role as enum ('admin', 'editor', 'project_manager', 'viewer');
create type public.member_status as enum ('online', 'away', 'offline');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked');
create type public.project_status as enum ('planning', 'in_progress', 'on_hold', 'completed');
create type public.task_status as enum ('todo', 'planned', 'in_progress', 'done');
create type public.task_priority as enum ('low', 'medium', 'high');

-- ----------------------------------------------------------------------------
-- profiles — one row per auth.users, created by a trigger (see migration 0002)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile mirrored from auth.users for display purposes.';

-- ----------------------------------------------------------------------------
-- workspaces — one workspace = one client company (e.g. "BETdigital")
-- ----------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  storage_limit_gb numeric not null default 200,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- workspace_members — links a user to a workspace with a role + profile info
-- ----------------------------------------------------------------------------
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'viewer',
  job_title text,
  department text,
  status public.member_status not null default 'offline',
  last_active_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index workspace_members_workspace_id_idx on public.workspace_members (workspace_id);
create index workspace_members_user_id_idx on public.workspace_members (user_id);

-- ----------------------------------------------------------------------------
-- workspace_invitations — pending invites to join a workspace
-- ----------------------------------------------------------------------------
create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role public.member_role not null default 'viewer',
  invited_by uuid references public.profiles (id) on delete set null,
  status public.invitation_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create unique index workspace_invitations_pending_unique
  on public.workspace_invitations (workspace_id, lower(email))
  where (status = 'pending');

create index workspace_invitations_workspace_id_idx on public.workspace_invitations (workspace_id);

-- ----------------------------------------------------------------------------
-- projects
-- ----------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  reference text,
  name text not null,
  client text,
  location text,
  status public.project_status not null default 'in_progress',
  progress smallint not null default 0 check (progress between 0 and 100),
  start_date date,
  end_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_workspace_id_idx on public.projects (workspace_id);

-- ----------------------------------------------------------------------------
-- project_members — which workspace members are staffed on a project
-- ----------------------------------------------------------------------------
create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  member_id uuid not null references public.workspace_members (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (project_id, member_id)
);

-- ----------------------------------------------------------------------------
-- tasks
-- ----------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid references public.workspace_members (id) on delete set null,
  due_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index tasks_workspace_id_idx on public.tasks (workspace_id);
create index tasks_project_id_idx on public.tasks (project_id);

-- ----------------------------------------------------------------------------
-- documents
-- ----------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  folder text not null default 'Général',
  name text not null,
  file_type text not null,
  size_bytes bigint not null default 0,
  storage_path text,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index documents_workspace_id_idx on public.documents (workspace_id);
create index documents_project_id_idx on public.documents (project_id);

-- ----------------------------------------------------------------------------
-- plans — technical drawings (PDF/DWG) shown on the "Plans" grid
-- ----------------------------------------------------------------------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  name text not null,
  category text,
  file_type text not null,
  size_bytes bigint not null default 0,
  storage_path text,
  thumbnail_path text,
  is_starred boolean not null default false,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index plans_workspace_id_idx on public.plans (workspace_id);
create index plans_project_id_idx on public.plans (project_id);

-- ----------------------------------------------------------------------------
-- partners — subcontractors / suppliers / clients
-- ----------------------------------------------------------------------------
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  category text,
  contact_name text,
  email text,
  phone text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index partners_workspace_id_idx on public.partners (workspace_id);

-- ----------------------------------------------------------------------------
-- activity_log — powers every "Activité récente" panel
-- ----------------------------------------------------------------------------
create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  verb text not null,
  target_label text,
  project_id uuid references public.projects (id) on delete set null,
  created_at timestamptz not null default now()
);

create index activity_log_workspace_id_idx on public.activity_log (workspace_id, created_at desc);

-- ----------------------------------------------------------------------------
-- updated_at maintenance
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Storage buckets used by the app (private; access granted via RLS policies)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('documents', 'documents', false),
  ('plans', 'plans', false),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;
