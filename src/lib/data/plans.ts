import { createClient } from "@/lib/supabase/server";
import { getSignedFileUrl } from "@/lib/data/storage";
import type { PlanRow } from "@/types";

export interface PaginatedPlans {
  plans: PlanRow[];
  total: number;
}

export interface PlanStats {
  total: number;
  projectCount: number;
  totalBytes: number;
  lastUpdated: string | null;
}

function normalizePlan(row: any): PlanRow {
  return { ...row, project: Array.isArray(row.project) ? row.project[0] ?? null : row.project };
}

export async function getPlans(
  workspaceId: string,
  {
    page = 1,
    pageSize = 8,
    search = "",
    category,
    projectId,
  }: { page?: number; pageSize?: number; search?: string; category?: string; projectId?: string } = {}
): Promise<PaginatedPlans> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("plans")
    .select(`*, project:projects(id, name)`, { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search.trim()) query = query.ilike("name", `%${search}%`);
  if (category) query = query.eq("category", category);
  if (projectId) query = query.eq("project_id", projectId);

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger les plans : ${error.message}`);

  const plans = (data ?? []).map(normalizePlan);

  const withThumbnails = await Promise.all(
    plans.map(async (plan) => ({
      ...plan,
      thumbnail_url: await getSignedFileUrl("plans", plan.thumbnail_path ?? plan.storage_path),
    }))
  );

  return { plans: withThumbnails, total: count ?? 0 };
}

export async function getPlanStats(workspaceId: string): Promise<PlanStats> {
  const supabase = createClient();

  const { data: rows, count } = await supabase
    .from("plans")
    .select("project_id, size_bytes, created_at", { count: "exact" })
    .eq("workspace_id", workspaceId);

  const projectCount = new Set((rows ?? []).map((r) => r.project_id).filter(Boolean)).size;
  const totalBytes = (rows ?? []).reduce((sum, r) => sum + (r.size_bytes ?? 0), 0);
  const lastUpdated = (rows ?? [])
    .map((r) => r.created_at)
    .sort()
    .at(-1) ?? null;

  return { total: count ?? 0, projectCount, totalBytes, lastUpdated };
}
