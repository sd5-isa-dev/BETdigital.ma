import { createClient } from "@/lib/supabase/server";
import type { DocumentRow } from "@/types";

export interface PaginatedDocuments {
  documents: DocumentRow[];
  total: number;
}

export interface DocumentStats {
  total: number;
  folders: number;
  byFileType: Record<string, number>;
}

function normalizeDocument(row: any): DocumentRow {
  return {
    ...row,
    project: Array.isArray(row.project) ? row.project[0] ?? null : row.project,
    uploader: Array.isArray(row.uploader) ? row.uploader[0] ?? null : row.uploader,
  };
}

export async function getDocuments(
  workspaceId: string,
  {
    page = 1,
    pageSize = 8,
    search = "",
    fileType,
    projectId,
  }: { page?: number; pageSize?: number; search?: string; fileType?: string; projectId?: string } = {}
): Promise<PaginatedDocuments> {
  const supabase = createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("documents")
    .select(`*, project:projects(id, name), uploader:profiles(id, full_name, avatar_url, created_at)`, {
      count: "exact",
    })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search.trim()) query = query.ilike("name", `%${search}%`);
  if (fileType) query = query.eq("file_type", fileType);
  if (projectId) query = query.eq("project_id", projectId);

  const { data, error, count } = await query;
  if (error) throw new Error(`Impossible de charger les documents : ${error.message}`);

  return { documents: (data ?? []).map(normalizeDocument), total: count ?? 0 };
}

export async function getDocumentStats(workspaceId: string): Promise<DocumentStats> {
  const supabase = createClient();

  const [{ count: total }, { data: rows }] = await Promise.all([
    supabase.from("documents").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("documents").select("folder, file_type").eq("workspace_id", workspaceId),
  ]);

  const folders = new Set((rows ?? []).map((r) => r.folder)).size;
  const byFileType: Record<string, number> = {};
  for (const row of rows ?? []) {
    byFileType[row.file_type] = (byFileType[row.file_type] ?? 0) + 1;
  }

  return { total: total ?? 0, folders, byFileType };
}
