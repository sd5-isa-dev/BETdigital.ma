import { createClient } from "@/lib/supabase/server";
import { getSignedFileUrl } from "@/lib/data/storage";
import type { DocumentRow, PlanRow, Project } from "@/types";

export async function getMyClientProjects(clientUserId: string): Promise<Project[]> {
  const supabase = createClient();

  const { data: links, error: linkError } = await supabase
    .from("project_clients")
    .select("project_id")
    .eq("client_user_id", clientUserId);

  if (linkError) throw new Error(`Impossible de charger vos projets : ${linkError.message}`);
  if (!links || links.length === 0) return [];

  const { data, error } = await supabase
    .from("projects")
    .select(
      `*, assigned_technician:workspace_members(id, job_title, profile:profiles(id, full_name, avatar_url, created_at))`
    )
    .in(
      "id",
      links.map((l) => l.project_id)
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Impossible de charger vos projets : ${error.message}`);

  return (data ?? []).map((row: any) => ({
    ...row,
    assigned_technician: Array.isArray(row.assigned_technician) ? row.assigned_technician[0] ?? null : row.assigned_technician,
  })) as Project[];
}

export async function getClientProjectById(projectId: string): Promise<Project | null> {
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
  return {
    ...row,
    assigned_technician: Array.isArray(row.assigned_technician) ? row.assigned_technician[0] ?? null : row.assigned_technician,
  } as Project;
}

export async function getSharedDocuments(projectId: string): Promise<DocumentRow[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("project_id", projectId)
    .eq("visible_to_client", true)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Impossible de charger les documents partagés : ${error.message}`);
  return (data ?? []) as DocumentRow[];
}

export async function getSharedPlans(projectId: string): Promise<PlanRow[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("project_id", projectId)
    .eq("visible_to_client", true)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Impossible de charger les plans partagés : ${error.message}`);

  const plans = (data ?? []) as PlanRow[];
  return Promise.all(
    plans.map(async (plan) => ({
      ...plan,
      thumbnail_url: await getSignedFileUrl("plans", plan.thumbnail_path ?? plan.storage_path),
    }))
  );
}
