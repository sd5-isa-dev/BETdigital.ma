import { createClient } from "@/lib/supabase/server";
import type { ProjectMessage } from "@/types";

export async function getProjectMessages(projectId: string): Promise<ProjectMessage[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("project_messages")
    .select(`*, sender:profiles(id, full_name, avatar_url, created_at)`)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Impossible de charger la conversation : ${error.message}`);

  return (data ?? []).map((row: any) => ({
    ...row,
    sender: Array.isArray(row.sender) ? row.sender[0] ?? null : row.sender,
  })) as ProjectMessage[];
}
