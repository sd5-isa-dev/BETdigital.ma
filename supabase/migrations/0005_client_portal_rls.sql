-- ============================================================================
-- BETdigital — Client portal: RLS, helper functions, RPCs
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper functions
-- ----------------------------------------------------------------------------
create or replace function public.is_project_client(_project_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.project_clients
    where project_id = _project_id and client_user_id = auth.uid()
  );
$$;

create or replace function public.is_assigned_technician(_project_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    join public.workspace_members wm on wm.id = p.assigned_technician_id
    where p.id = _project_id and wm.user_id = auth.uid()
  );
$$;

create or replace function public.is_project_team(_project_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.is_assigned_technician(_project_id)
    or exists (
      select 1 from public.projects p
      where p.id = _project_id and public.is_workspace_admin(p.workspace_id)
    );
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS on new tables
-- ----------------------------------------------------------------------------
alter table public.project_clients enable row level security;
alter table public.project_messages enable row level security;

-- ----------------------------------------------------------------------------
-- projects — extend visibility to the owning client (existing "members can
-- read projects" policy already covers the internal team; this adds the
-- client's own view as an additional permissive policy).
-- ----------------------------------------------------------------------------
create policy "clients can read their own projects"
  on public.projects for select
  using (public.is_project_client(id));

-- ----------------------------------------------------------------------------
-- project_clients
-- ----------------------------------------------------------------------------
create policy "clients and team can read project-client links"
  on public.project_clients for select
  using (
    client_user_id = auth.uid()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and public.is_workspace_member(p.workspace_id)
    )
  );

-- Row creation happens exclusively through submit_project_request() below.

-- ----------------------------------------------------------------------------
-- project_messages
-- ----------------------------------------------------------------------------
create policy "participants can read project messages"
  on public.project_messages for select
  using (public.is_project_client(project_id) or public.is_project_team(project_id));

create policy "participants can send project messages"
  on public.project_messages for insert
  with check (
    sender_id = auth.uid()
    and (
      (sender_role = 'client' and public.is_project_client(project_id))
      or (sender_role = 'team' and public.is_project_team(project_id))
    )
  );

-- ----------------------------------------------------------------------------
-- documents / plans — clients may read rows explicitly marked shareable on a
-- project they own. This is an additional permissive SELECT policy; it does
-- not touch the existing team-facing policies from migration 0002.
-- ----------------------------------------------------------------------------
create policy "clients can read shared documents"
  on public.documents for select
  using (visible_to_client and public.is_project_client(project_id));

create policy "clients can read their own uploaded documents"
  on public.documents for select
  using (project_id is not null and public.is_project_client(project_id) and uploaded_by = auth.uid());

create policy "clients can read shared plans"
  on public.plans for select
  using (visible_to_client and public.is_project_client(project_id));

-- ----------------------------------------------------------------------------
-- RPC: a client submits a new project request. Runs as table owner so it can
-- insert into `projects` (normally contributor-only) and `project_clients`
-- (normally not directly insertable) in one transaction.
-- ----------------------------------------------------------------------------
create or replace function public.submit_project_request(
  _workspace_slug text,
  _name text,
  _client_company text default null,
  _description text default null
)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  ws_id uuid;
  proj public.projects;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if coalesce(trim(_name), '') = '' then
    raise exception 'Project name is required';
  end if;

  select id into ws_id from public.workspaces where slug = _workspace_slug;
  if ws_id is null then
    raise exception 'Unknown workspace: %', _workspace_slug;
  end if;

  insert into public.projects (workspace_id, name, client, status, phase, client_notes, progress, created_by)
  values (ws_id, trim(_name), nullif(trim(_client_company), ''), 'planning', 'submitted', _description, 0, auth.uid())
  returning * into proj;

  insert into public.project_clients (project_id, client_user_id)
  values (proj.id, auth.uid());

  insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
  values (ws_id, auth.uid(), 'a soumis une nouvelle demande de projet', proj.name, proj.id);

  return proj;
end;
$$;

grant execute on function public.submit_project_request(text, text, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- Realtime — the chat panel subscribes to INSERTs on this table.
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.project_messages;

-- ----------------------------------------------------------------------------
-- Client-initiated uploads — a client may attach files to their OWN project
-- even though they are not a workspace_member/contributor. Scoped tightly:
-- only documents (not plans — those are team deliverables) on a project the
-- client actually owns, and only into the same workspace-scoped storage path
-- convention already used everywhere else ("{workspace_id}/{filename}").
-- ----------------------------------------------------------------------------
create or replace function public.is_workspace_client(_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.project_clients pc
    join public.projects p on p.id = pc.project_id
    where p.workspace_id = _workspace_id and pc.client_user_id = auth.uid()
  );
$$;

create policy "clients can attach documents to their own project"
  on public.documents for insert
  with check (project_id is not null and public.is_project_client(project_id));

create policy "clients can upload files for their own workspace project"
  on storage.objects for insert
  with check (
    bucket_id = 'documents'
    and public.is_workspace_client(public.safe_uuid((storage.foldername(name))[1]))
  );
