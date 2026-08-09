import { createClient } from "@/lib/supabase/server";
import type { Partner } from "@/types";

export interface PaginatedPartners {
  partners: Partner[];
  total: number;
}

export async function getPartners(
  workspaceId: string,
  { page = 1, pageSize = 8, search = "" }: { page?: number; pageSize?: number; search?: string } = {}
): Promise<PaginatedPartners> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("partners")
    .select("*", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search.trim()) query = query.ilike("name", `%${search}%`);

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger les partenaires : ${error.message}`);

  return { partners: (data ?? []) as Partner[], total: count ?? 0 };
}
