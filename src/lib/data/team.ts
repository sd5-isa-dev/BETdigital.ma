import { createClient } from "@/lib/supabase/server";
import type { WorkspaceInvitation, WorkspaceMember } from "@/types";

export interface PaginatedMembers {
  members: WorkspaceMember[];
  total: number;
}

export async function getWorkspaceMembers(
  workspaceId: string,
  { page = 1, pageSize = 8, search = "" }: { page?: number; pageSize?: number; search?: string } = {}
): Promise<PaginatedMembers> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("workspace_members")
    .select(
      `id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
       profile:profiles(id, full_name, avatar_url, created_at)`,
      { count: "exact" }
    )
    .eq("workspace_id", workspaceId)
    .order("joined_at", { ascending: true })
    .range(from, to);

  if (search.trim()) {
    // Search by job title / department directly; name search happens via the
    // embedded profile, which PostgREST can't filter on with `.ilike` — so we
    // fall back to filtering job_title/department server-side here and let
    // the client do a light name filter pass on top for a snappy feel.
    query = query.or(`job_title.ilike.%${search}%,department.ilike.%${search}%`);
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger l'équipe : ${error.message}`);

  const members = (data ?? []).map((row: any) => ({
    ...row,
    profile: Array.isArray(row.profile) ? row.profile[0] ?? null : row.profile,
  })) as WorkspaceMember[];

  return { members, total: count ?? 0 };
}

export interface DepartmentGroup {
  department: string;
  count: number;
  members: WorkspaceMember[];
}

export async function getMembersByDepartment(workspaceId: string): Promise<DepartmentGroup[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("workspace_members")
    .select(
      `id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
       profile:profiles(id, full_name, avatar_url, created_at)`
    )
    .eq("workspace_id", workspaceId);

  if (error) throw new Error(`Impossible de charger les groupes : ${error.message}`);

  const members = (data ?? []).map((row: any) => ({
    ...row,
    profile: Array.isArray(row.profile) ? row.profile[0] ?? null : row.profile,
  })) as WorkspaceMember[];

  const groups = new Map<string, WorkspaceMember[]>();
  for (const member of members) {
    const key = member.department?.trim() || "Sans département";
    groups.set(key, [...(groups.get(key) ?? []), member]);
  }

  return Array.from(groups.entries())
    .map(([department, groupMembers]) => ({ department, count: groupMembers.length, members: groupMembers }))
    .sort((a, b) => b.count - a.count);
}

export async function getPendingInvitations(workspaceId: string): Promise<WorkspaceInvitation[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("workspace_invitations")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Impossible de charger les invitations : ${error.message}`);
  return (data ?? []) as WorkspaceInvitation[];
}
