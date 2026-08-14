"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";
import type { ProjectPhase, ProjectStatus } from "@/types";

export interface CreateProjectInput {
  workspaceId: string;
  name: string;
  client?: string;
  location?: string;
  reference?: string;
  startDate?: string;
  endDate?: string;
}

export async function createProjectAction(input: CreateProjectInput): Promise<ActionResult> {
  if (!input.name.trim()) return { error: "Le nom du projet est requis." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: input.workspaceId,
      name: input.name.trim(),
      client: input.client?.trim() || null,
      location: input.location?.trim() || null,
      reference: input.reference?.trim() || null,
      start_date: input.startDate || null,
      end_date: input.endDate || null,
      created_by: user?.id ?? null,
    })
    .select("id")
    .single();

  if (error) {
    return {
      error: error.message.includes("row-level security")
        ? "Vous n'avez pas les droits pour créer un projet."
        : error.message,
    };
  }

  revalidatePath("/app/projects");
  revalidatePath("/app");
  redirect(`/app/projects/${data.id}`);
}

export async function updateProjectAction(
  projectId: string,
  updates: Partial<{ name: string; client: string; location: string; status: ProjectStatus; progress: number }>
): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("projects").update(updates).eq("id", projectId);

  if (error) return { error: "Vous n'avez pas les droits pour modifier ce projet." };

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath("/app/projects");
  revalidatePath("/app");
  return {};
}

export async function addProjectMemberAction(projectId: string, memberId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("project_members").insert({ project_id: projectId, member_id: memberId });

  if (error) return { error: "Impossible d'ajouter ce membre au projet." };

  revalidatePath(`/app/projects/${projectId}`);
  return {};
}

export async function removeProjectMemberAction(projectId: string, memberId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("member_id", memberId);

  if (error) return { error: "Impossible de retirer ce membre du projet." };

  revalidatePath(`/app/projects/${projectId}`);
  return {};
}

// ---------------------------------------------------------------------------
// Client portal
// ---------------------------------------------------------------------------
export interface SubmitProjectRequestInput {
  workspaceSlug: string;
  name: string;
  clientCompany?: string;
  description?: string;
}

export async function submitProjectRequestAction(input: SubmitProjectRequestInput): Promise<ActionResult> {
  if (!input.name.trim()) return { error: "Le nom du projet est requis." };

  const supabase = createClient();
  const { data, error } = await supabase.rpc("submit_project_request", {
    _workspace_slug: input.workspaceSlug,
    _name: input.name,
    _client_company: input.clientCompany ?? null,
    _description: input.description ?? null,
  });

  if (error) {
    return { error: error.message.includes("Unknown workspace") ? "Espace de travail introuvable." : error.message };
  }

  revalidatePath("/client/dashboard");
  redirect(`/client/projects/${data.id}`);
}

// ---------------------------------------------------------------------------
// Admin: technician assignment & phase tracking
// ---------------------------------------------------------------------------
export async function assignTechnicianAction(projectId: string, memberId: string | null): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("projects").update({ assigned_technician_id: memberId }).eq("id", projectId);

  if (error) return { error: "Vous n'avez pas les droits pour assigner un technicien." };

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath("/app/projects");
  return {};
}

export async function updateProjectPhaseAction(projectId: string, phase: ProjectPhase): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("projects").update({ phase }).eq("id", projectId);

  if (error) return { error: "Vous n'avez pas les droits pour modifier la phase de ce projet." };

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath("/client/dashboard");
  revalidatePath(`/client/projects/${projectId}`);
  return {};
}
