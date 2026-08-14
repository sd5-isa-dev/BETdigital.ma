import { createClient } from "@/lib/supabase/server";
import type { Project, WorkspaceMember } from "@/types";

export interface PaginatedProjects {
  projects: Project[];
  total: number;
}

export async function getProjects(
  workspaceId: string,
  { page = 1, pageSize = 8, search = "" }: { page?: number; pageSize?: number; search?: string } = {}
): Promise<PaginatedProjects> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("projects")
    .select("*", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search.trim()) {
    query = query.ilike("name", `%${search}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger les projets : ${error.message}`);

  const projects = (data ?? []) as Project[];
  if (projects.length === 0) return { projects: [], total: count ?? 0 };

  const { data: stats } = await supabase
    .from("project_stats")
    .select("*")
    .in(
      "project_id",
      projects.map((p) => p.id)
    );

  const { data: clientLinks } = await supabase
    .from("project_clients")
    .select("project_id")
    .in(
      "project_id",
      projects.map((p) => p.id)
    );

  const statsById = new Map((stats ?? []).map((s: any) => [s.project_id, s]));
  const clientSubmittedIds = new Set((clientLinks ?? []).map((l) => l.project_id));

  return {
    projects: projects.map((p) => ({
      ...p,
      member_count: statsById.get(p.id)?.member_count ?? 0,
      task_count: statsById.get(p.id)?.task_count ?? 0,
      document_count: statsById.get(p.id)?.document_count ?? 0,
      is_client_submitted: clientSubmittedIds.has(p.id),
    })),
    total: count ?? 0,
  };
}

export async function getProjectById(projectId: string): Promise<Project | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("projects")
    .select(
      `*, assigned_technician:workspace_members(id, job_title, profile:profiles(id, full_name, avatar_url, created_at))`
    )
    .eq("id", projectId)
    .maybeSingle();

  if (error) throw new Error(`Impossible de charger le projet : ${error.message}`);
  if (!data) return null;

  const row = data as any;
  const project: Project = {
    ...row,
    assigned_technician: Array.isArray(row.assigned_technician) ? row.assigned_technician[0] ?? null : row.assigned_technician,
  };

  const { data: clientLink } = await supabase
    .from("project_clients")
    .select("client:profiles(id, full_name, avatar_url, created_at)")
    .eq("project_id", projectId)
    .maybeSingle();

  if (clientLink) {
    const client = Array.isArray((clientLink as any).client) ? (clientLink as any).client[0] : (clientLink as any).client;
    project.owning_client = client ?? null;
  }

  return project;
}

/** Workspace members eligible to be assigned as a project's technician (any non-viewer role). */
export async function getAssignableTechnicians(workspaceId: string): Promise<WorkspaceMember[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("workspace_members")
    .select(
      `id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
       profile:profiles(id, full_name, avatar_url, created_at)`
    )
    .eq("workspace_id", workspaceId)
    .neq("role", "viewer");

  if (error) throw new Error(`Impossible de charger les techniciens : ${error.message}`);

  return (data ?? []).map((row: any) => ({
    ...row,
    profile: Array.isArray(row.profile) ? row.profile[0] ?? null : row.profile,
  })) as WorkspaceMember[];
}

export async function getProjectMembers(projectId: string): Promise<WorkspaceMember[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("project_members")
    .select(
      `member:workspace_members(id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
         profile:profiles(id, full_name, avatar_url, created_at))`
    )
    .eq("project_id", projectId);

  if (error) throw new Error(`Impossible de charger l'équipe du projet : ${error.message}`);

  return (data ?? [])
    .map((row: any) => {
      const member = Array.isArray(row.member) ? row.member[0] : row.member;
      if (!member) return null;
      return { ...member, profile: Array.isArray(member.profile) ? member.profile[0] ?? null : member.profile };
    })
    .filter(Boolean) as WorkspaceMember[];
}

/** All workspace members not yet staffed on this project — for the "add member" picker. */
export async function getAssignableMembers(workspaceId: string, projectId: string): Promise<WorkspaceMember[]> {
  const supabase = createClient();

  const [{ data: allMembers, error: membersError }, { data: staffed, error: staffedError }] = await Promise.all([
    supabase
      .from("workspace_members")
      .select(
        `id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
         profile:profiles(id, full_name, avatar_url, created_at)`
      )
      .eq("workspace_id", workspaceId),
    supabase.from("project_members").select("member_id").eq("project_id", projectId),
  ]);

  if (membersError) throw new Error(membersError.message);
  if (staffedError) throw new Error(staffedError.message);

  const staffedIds = new Set((staffed ?? []).map((s) => s.member_id));

  return (allMembers ?? [])
    .filter((m) => !staffedIds.has(m.id))
    .map((row: any) => ({
      ...row,
      profile: Array.isArray(row.profile) ? row.profile[0] ?? null : row.profile,
    })) as WorkspaceMember[];
}
