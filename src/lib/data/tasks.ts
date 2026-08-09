import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/types";

export interface PaginatedTasks {
  tasks: Task[];
  total: number;
}

export interface TaskStats {
  total: number;
  done: number;
  inProgress: number;
  todo: number;
}

function normalizeTask(row: any): Task {
  return {
    ...row,
    project: Array.isArray(row.project) ? row.project[0] ?? null : row.project,
    assignee: Array.isArray(row.assignee) ? row.assignee[0] ?? null : row.assignee,
  };
}

export async function getTasks(
  workspaceId: string,
  {
    page = 1,
    pageSize = 8,
    search = "",
    projectId,
    assigneeId,
  }: { page?: number; pageSize?: number; search?: string; projectId?: string; assigneeId?: string } = {}
): Promise<PaginatedTasks> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("tasks")
    .select(
      `*, project:projects(id, name), assignee:workspace_members(id, job_title, profile:profiles(id, full_name, avatar_url, created_at))`,
      { count: "exact" }
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search.trim()) query = query.ilike("title", `%${search}%`);
  if (projectId) query = query.eq("project_id", projectId);
  if (assigneeId) query = query.eq("assignee_id", assigneeId);

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger les tâches : ${error.message}`);

  return { tasks: (data ?? []).map(normalizeTask), total: count ?? 0 };
}

export async function getTaskStats(workspaceId: string): Promise<TaskStats> {
  const supabase = createClient();

  const [{ count: total }, { count: done }, { count: inProgress }, { count: todo }] = await Promise.all([
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "done"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "in_progress"),
    supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .in("status", ["todo", "planned"]),
  ]);

  return { total: total ?? 0, done: done ?? 0, inProgress: inProgress ?? 0, todo: todo ?? 0 };
}
