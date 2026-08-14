"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

function fileTypeFromName(filename: string): string {
  const ext = filename.split(".").pop()?.toUpperCase();
  return ext || "FICHIER";
}

function storagePath(workspaceId: string, filename: string): string {
  const safeName = filename.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  return `${workspaceId}/${crypto.randomUUID()}-${safeName}`;
}

export interface UploadPlanInput {
  workspaceId: string;
  projectId?: string;
  category?: string;
}

export async function uploadPlanAction(input: UploadPlanInput, formData: FormData): Promise<ActionResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Veuillez sélectionner un fichier." };
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = storagePath(input.workspaceId, file.name);
  const { error: uploadError } = await supabase.storage
    .from("plans")
    .upload(path, file, { contentType: file.type || undefined });

  if (uploadError) {
    return {
      error: uploadError.message.includes("row-level security")
        ? "Vous n'avez pas les droits pour ajouter un plan."
        : `Échec du téléversement : ${uploadError.message}`,
    };
  }

  // Only image uploads (PNG/JPG exports of a plan) can be used directly as a
  // thumbnail. PDF/DWG originals get a generic file-type tile in the UI
  // instead of a fake preview image.
  const isImage = (file.type || "").startsWith("image/");

  const { error: insertError } = await supabase.from("plans").insert({
    workspace_id: input.workspaceId,
    project_id: input.projectId || null,
    category: input.category || null,
    name: file.name,
    file_type: fileTypeFromName(file.name),
    size_bytes: file.size,
    storage_path: path,
    thumbnail_path: isImage ? path : null,
    uploaded_by: user?.id ?? null,
  });

  if (insertError) {
    await supabase.storage.from("plans").remove([path]);
    return { error: insertError.message };
  }

  revalidatePath("/app/plans");
  revalidatePath("/app");
  if (input.projectId) revalidatePath(`/app/projects/${input.projectId}`);
  return {};
}

export async function togglePlanStarAction(planId: string, isStarred: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("plans").update({ is_starred: isStarred }).eq("id", planId);

  if (error) return { error: "Impossible de mettre à jour ce plan." };

  revalidatePath("/app/plans");
  return {};
}

export async function deletePlanAction(planId: string, storagePathToRemove: string | null): Promise<ActionResult> {
  const supabase = createClient();

  if (storagePathToRemove) {
    await supabase.storage.from("plans").remove([storagePathToRemove]);
  }

  const { error } = await supabase.from("plans").delete().eq("id", planId);
  if (error) return { error: "Impossible de supprimer ce plan." };

  revalidatePath("/app/plans");
  return {};
}

export async function togglePlanVisibilityAction(planId: string, visible: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("plans").update({ visible_to_client: visible }).eq("id", planId);

  if (error) return { error: "Impossible de modifier la visibilité de ce plan." };

  revalidatePath("/app/plans");
  return {};
}
