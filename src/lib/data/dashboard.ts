import { createClient } from "@/lib/supabase/server";
import type { Project, Task } from "@/types";

export interface DashboardStats {
  activeProjects: number;
  activeProjectsAddedThisMonth: number;
  tasksInProgress: number;
  tasksAddedThisWeek: number;
  documentsTotal: number;
  documentsAddedThisMonth: number;
  membersTotal: number;
  membersAddedRecently: number;
}

function isWithinDays(isoDate: string, days: number): boolean {
  const diff = Date.now() - new Date(isoDate).getTime();
  return diff >= 0 && diff <= days * 86400 * 1000;
}

export async function getDashboardStats(workspaceId: string): Promise<DashboardStats> {
  const supabase = createClient();

  const [{ count: activeProjects }, { count: tasksInProgress }, { count: documentsTotal }, { count: membersTotal }, { data: recentProjects }, { data: recentTasks }, { data: recentMembers }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .neq("status", "completed"),
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", workspaceId)
        .in("status", ["todo", "planned", "in_progress"]),
      supabase.from("documents").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
      supabase.from("workspace_members").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
      supabase.from("projects").select("created_at").eq("workspace_id", workspaceId),
      supabase.from("tasks").select("created_at").eq("workspace_id", workspaceId),
      supabase.from("workspace_members").select("joined_at").eq("workspace_id", workspaceId),
    ]);

  return {
    activeProjects: activeProjects ?? 0,
    activeProjectsAddedThisMonth: (recentProjects ?? []).filter((p) => isWithinDays(p.created_at, 30)).length,
    tasksInProgress: tasksInProgress ?? 0,
    tasksAddedThisWeek: (recentTasks ?? []).filter((t) => isWithinDays(t.created_at, 7)).length,
    documentsTotal: documentsTotal ?? 0,
    documentsAddedThisMonth: (recentTasks ?? []).filter((t) => isWithinDays(t.created_at, 30)).length,
    membersTotal: membersTotal ?? 0,
    membersAddedRecently: (recentMembers ?? []).filter((m) => isWithinDays(m.joined_at, 30)).length,
  };
}

export async function getProjectProgress(workspaceId: string, limit = 5): Promise<Project[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Impossible de charger les projets : ${error.message}`);
  return (data ?? []) as Project[];
}

export async function getUpcomingTasks(workspaceId: string, limit = 3): Promise<Task[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("tasks")
    .select(
      `*, project:projects(id, name), assignee:workspace_members(id, job_title, profile:profiles(id, full_name, avatar_url, created_at))`
    )
    .eq("workspace_id", workspaceId)
    .not("due_date", "is", null)
    .neq("status", "done")
    .gte("due_date", new Date().toISOString().slice(0, 10))
    .order("due_date", { ascending: true })
    .limit(limit);

  if (error) throw new Error(`Impossible de charger les échéances : ${error.message}`);

  return (data ?? []).map((row: any) => ({
    ...row,
    project: Array.isArray(row.project) ? row.project[0] ?? null : row.project,
    assignee: Array.isArray(row.assignee) ? row.assignee[0] ?? null : row.assignee,
  })) as Task[];
}
