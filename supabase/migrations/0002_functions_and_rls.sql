-- ============================================================================
-- BETdigital — RLS helper functions, policies, RPCs, activity triggers
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so they can safely be referenced inside
-- RLS policies on workspace_members without causing infinite recursion —
-- this is the pattern documented by Supabase for multi-tenant apps).
-- ----------------------------------------------------------------------------
create or replace function public.is_workspace_member(_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = _workspace_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.workspace_role(_workspace_id uuid)
returns public.member_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.workspace_members
  where workspace_id = _workspace_id
    and user_id = auth.uid();
$$;

create or replace function public.is_workspace_admin(_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.workspace_role(_workspace_id) = 'admin';
$$;

create or replace function public.is_workspace_contributor(_workspace_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.workspace_role(_workspace_id) in ('admin', 'editor', 'project_manager');
$$;

create or replace function public.safe_uuid(_val text)
returns uuid
language sql
immutable
as $$
  select case
    when _val ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then _val::uuid
    else null
  end;
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS everywhere
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.tasks enable row level security;
alter table public.documents enable row level security;
alter table public.plans enable row level security;
alter table public.partners enable row level security;
alter table public.activity_log enable row level security;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
create policy "profiles are readable by co-workspace members"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.workspace_members mine
      join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
      where mine.user_id = auth.uid()
        and theirs.user_id = public.profiles.id
    )
  );

create policy "users can update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ----------------------------------------------------------------------------
-- workspaces
-- ----------------------------------------------------------------------------
create policy "members can read their workspace"
  on public.workspaces for select
  using (public.is_workspace_member(id));

create policy "admins can update their workspace"
  on public.workspaces for update
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

-- Row creation happens exclusively through create_workspace_with_owner() below,
-- so there is intentionally no direct INSERT policy for regular users.

-- ----------------------------------------------------------------------------
-- workspace_members
-- ----------------------------------------------------------------------------
create policy "members can read their workspace roster"
  on public.workspace_members for select
  using (public.is_workspace_member(workspace_id));

create policy "admins can update members"
  on public.workspace_members for update
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));

create policy "admins can remove members"
  on public.workspace_members for delete
  using (public.is_workspace_admin(workspace_id) and user_id <> auth.uid());

-- Row creation happens exclusively through create_workspace_with_owner() and
-- accept_pending_invitations() below.

-- ----------------------------------------------------------------------------
-- workspace_invitations (admins only — invitees don't need direct read access,
-- acceptance is handled by the SECURITY DEFINER function below)
-- ----------------------------------------------------------------------------
create policy "admins can read invitations"
  on public.workspace_invitations for select
  using (public.is_workspace_admin(workspace_id));

-- Insert/update/delete happen exclusively through invite_member() and
-- revoke_invitation() below.

-- ----------------------------------------------------------------------------
-- projects
-- ----------------------------------------------------------------------------
create policy "members can read projects"
  on public.projects for select
  using (public.is_workspace_member(workspace_id));

create policy "contributors can create projects"
  on public.projects for insert
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can update projects"
  on public.projects for update
  using (public.is_workspace_contributor(workspace_id))
  with check (public.is_workspace_contributor(workspace_id));

create policy "admins can delete projects"
  on public.projects for delete
  using (public.is_workspace_admin(workspace_id));

-- ----------------------------------------------------------------------------
-- project_members
-- ----------------------------------------------------------------------------
create policy "members can read project staffing"
  on public.project_members for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and public.is_workspace_member(p.workspace_id)
    )
  );

create policy "contributors can manage project staffing"
  on public.project_members for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and public.is_workspace_contributor(p.workspace_id)
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id and public.is_workspace_contributor(p.workspace_id)
    )
  );

-- ----------------------------------------------------------------------------
-- tasks
-- ----------------------------------------------------------------------------
create policy "members can read tasks"
  on public.tasks for select
  using (public.is_workspace_member(workspace_id));

create policy "contributors can create tasks"
  on public.tasks for insert
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can update tasks"
  on public.tasks for update
  using (public.is_workspace_contributor(workspace_id))
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can delete tasks"
  on public.tasks for delete
  using (public.is_workspace_contributor(workspace_id));

-- ----------------------------------------------------------------------------
-- documents
-- ----------------------------------------------------------------------------
create policy "members can read documents"
  on public.documents for select
  using (public.is_workspace_member(workspace_id));

create policy "contributors can add documents"
  on public.documents for insert
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can update documents"
  on public.documents for update
  using (public.is_workspace_contributor(workspace_id))
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can delete documents"
  on public.documents for delete
  using (public.is_workspace_contributor(workspace_id));

-- ----------------------------------------------------------------------------
-- plans
-- ----------------------------------------------------------------------------
create policy "members can read plans"
  on public.plans for select
  using (public.is_workspace_member(workspace_id));

create policy "contributors can add plans"
  on public.plans for insert
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can update plans"
  on public.plans for update
  using (public.is_workspace_contributor(workspace_id))
  with check (public.is_workspace_contributor(workspace_id));

create policy "contributors can delete plans"
  on public.plans for delete
  using (public.is_workspace_contributor(workspace_id));

-- ----------------------------------------------------------------------------
-- partners
-- ----------------------------------------------------------------------------
create policy "members can read partners"
  on public.partners for select
  using (public.is_workspace_member(workspace_id));

create policy "contributors can manage partners"
  on public.partners for all
  using (public.is_workspace_contributor(workspace_id))
  with check (public.is_workspace_contributor(workspace_id));

-- ----------------------------------------------------------------------------
-- activity_log
-- ----------------------------------------------------------------------------
create policy "members can read activity"
  on public.activity_log for select
  using (public.is_workspace_member(workspace_id));

-- Rows are only ever written by the trigger functions below (SECURITY DEFINER),
-- so there is no client-facing INSERT policy.

-- ============================================================================
-- RPCs (SECURITY DEFINER) — the only way privileged rows get written
-- ============================================================================

-- Creates a brand-new workspace and makes the caller its first admin.
create or replace function public.create_workspace_with_owner(
  _name text,
  _job_title text default null,
  _department text default null
)
returns public.workspaces
language plpgsql
security definer
set search_path = public
as $$
declare
  ws public.workspaces;
  base_slug text;
  final_slug text;
  suffix int := 0;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  base_slug := lower(regexp_replace(coalesce(nullif(trim(_name), ''), 'workspace'), '[^a-zA-Z0-9]+', '-', 'g'));
  base_slug := trim(both '-' from base_slug);
  if base_slug = '' then
    base_slug := 'workspace';
  end if;
  final_slug := base_slug;

  while exists (select 1 from public.workspaces where slug = final_slug) loop
    suffix := suffix + 1;
    final_slug := base_slug || '-' || suffix;
  end loop;

  insert into public.workspaces (name, slug, created_by)
  values (coalesce(nullif(trim(_name), ''), 'Mon espace'), final_slug, auth.uid())
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, role, job_title, department, status)
  values (ws.id, auth.uid(), 'admin', _job_title, _department, 'online');

  return ws;
end;
$$;

grant execute on function public.create_workspace_with_owner(text, text, text) to authenticated;

-- Joins the caller to every workspace that has a pending invite for their email.
create or replace function public.accept_pending_invitations()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inv record;
  uid uuid := auth.uid();
  uemail text;
begin
  if uid is null then
    return;
  end if;

  select email into uemail from auth.users where id = uid;
  if uemail is null then
    return;
  end if;

  for inv in
    select * from public.workspace_invitations
    where lower(email) = lower(uemail) and status = 'pending'
  loop
    insert into public.workspace_members (workspace_id, user_id, role)
    values (inv.workspace_id, uid, inv.role)
    on conflict (workspace_id, user_id) do nothing;

    update public.workspace_invitations
      set status = 'accepted', responded_at = now()
      where id = inv.id;
  end loop;
end;
$$;

grant execute on function public.accept_pending_invitations() to authenticated;

-- Admin-only: create (or refresh) a pending invitation.
create or replace function public.invite_member(
  _workspace_id uuid,
  _email text,
  _role public.member_role default 'viewer'
)
returns public.workspace_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.workspace_invitations;
begin
  if not public.is_workspace_admin(_workspace_id) then
    raise exception 'Not authorized';
  end if;

  insert into public.workspace_invitations (workspace_id, email, role, invited_by)
  values (_workspace_id, lower(_email), _role, auth.uid())
  on conflict (workspace_id, lower(email)) where (status = 'pending')
  do update set role = excluded.role, created_at = now()
  returning * into inv;

  return inv;
end;
$$;

grant execute on function public.invite_member(uuid, text, public.member_role) to authenticated;

-- Admin-only: revoke a pending invitation.
create or replace function public.revoke_invitation(_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  wid uuid;
begin
  select workspace_id into wid from public.workspace_invitations where id = _invitation_id;

  if wid is null or not public.is_workspace_admin(wid) then
    raise exception 'Not authorized';
  end if;

  delete from public.workspace_invitations where id = _invitation_id;
end;
$$;

grant execute on function public.revoke_invitation(uuid) to authenticated;

-- ============================================================================
-- Activity log triggers — the "Activité récente" panels populate themselves
-- ============================================================================
create or replace function public.log_document_upload()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
  values (new.workspace_id, new.uploaded_by, 'a téléversé un document', new.name, new.project_id);
  return new;
end;
$$;

create trigger trg_log_document_upload
  after insert on public.documents
  for each row execute function public.log_document_upload();

create or replace function public.log_plan_upload()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
  values (new.workspace_id, new.uploaded_by, 'a ajouté un plan', new.name, new.project_id);
  return new;
end;
$$;

create trigger trg_log_plan_upload
  after insert on public.plans
  for each row execute function public.log_plan_upload();

create or replace function public.log_task_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
  values (new.workspace_id, new.created_by, 'a créé une tâche', new.title, new.project_id);
  return new;
end;
$$;

create trigger trg_log_task_created
  after insert on public.tasks
  for each row execute function public.log_task_created();

create or replace function public.log_task_completed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at = now();
    insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
    values (new.workspace_id, coalesce(auth.uid(), new.created_by), 'a terminé la tâche', new.title, new.project_id);
  end if;
  return new;
end;
$$;

create trigger trg_log_task_completed
  before update on public.tasks
  for each row execute function public.log_task_completed();

create or replace function public.log_member_joined()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (workspace_id, actor_id, verb, target_label)
  values (new.workspace_id, new.user_id, 'a rejoint l''équipe', new.job_title);
  return new;
end;
$$;

create trigger trg_log_member_joined
  after insert on public.workspace_members
  for each row execute function public.log_member_joined();

create or replace function public.log_project_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (workspace_id, actor_id, verb, target_label, project_id)
  values (new.workspace_id, new.created_by, 'a créé le projet', new.name, new.id);
  return new;
end;
$$;

create trigger trg_log_project_created
  after insert on public.projects
  for each row execute function public.log_project_created();

-- ============================================================================
-- Storage policies (bucket paths are always "{workspace_id}/{filename}")
-- ============================================================================
create policy "members can read workspace files"
  on storage.objects for select
  using (
    bucket_id in ('documents', 'plans')
    and public.is_workspace_member(public.safe_uuid((storage.foldername(name))[1]))
  );

create policy "contributors can upload workspace files"
  on storage.objects for insert
  with check (
    bucket_id in ('documents', 'plans')
    and public.is_workspace_contributor(public.safe_uuid((storage.foldername(name))[1]))
  );

create policy "contributors can update workspace files"
  on storage.objects for update
  using (
    bucket_id in ('documents', 'plans')
    and public.is_workspace_contributor(public.safe_uuid((storage.foldername(name))[1]))
  );

create policy "contributors can delete workspace files"
  on storage.objects for delete
  using (
    bucket_id in ('documents', 'plans')
    and public.is_workspace_contributor(public.safe_uuid((storage.foldername(name))[1]))
  );

create policy "anyone can read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "users can manage their own avatar"
  on storage.objects for all
  using (bucket_id = 'avatars' and owner = auth.uid())
  with check (bucket_id = 'avatars' and owner = auth.uid());

-- ============================================================================
-- Storage usage view — powers the storage donut on the dashboard & documents page
-- ============================================================================
create or replace view public.workspace_storage_usage
  with (security_invoker = true) as
select
  w.id as workspace_id,
  coalesce((select sum(size_bytes) from public.documents d where d.workspace_id = w.id), 0) as documents_bytes,
  coalesce((select sum(size_bytes) from public.plans p where p.workspace_id = w.id), 0) as plans_bytes
from public.workspaces w;

-- ============================================================================
-- New-user bootstrap — mirrors every auth.users row into public.profiles
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
