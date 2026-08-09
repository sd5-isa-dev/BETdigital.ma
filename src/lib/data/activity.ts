import { createClient } from "@/lib/supabase/server";
import type { ActivityEntry } from "@/types";

export async function getRecentActivity(workspaceId: string, limit = 6): Promise<ActivityEntry[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("activity_log")
    .select(
      `id, workspace_id, actor_id, verb, target_label, project_id, created_at,
       actor:profiles(id, full_name, avatar_url, created_at),
       project:projects(id, name)`
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Impossible de charger l'activité récente : ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    ...row,
    actor: Array.isArray(row.actor) ? row.actor[0] ?? null : row.actor,
    project: Array.isArray(row.project) ? row.project[0] ?? null : row.project,
  })) as ActivityEntry[];
}
