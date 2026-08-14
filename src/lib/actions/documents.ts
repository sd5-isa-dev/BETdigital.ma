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

export interface UploadDocumentInput {
  workspaceId: string;
  projectId?: string;
  folder: string;
}

export async function uploadDocumentAction(
  input: UploadDocumentInput,
  formData: FormData
): Promise<ActionResult> {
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
    .from("documents")
    .upload(path, file, { contentType: file.type || undefined });

  if (uploadError) {
    return {
      error: uploadError.message.includes("row-level security")
        ? "Vous n'avez pas les droits pour ajouter un document."
        : `Échec du téléversement : ${uploadError.message}`,
    };
  }

  const { error: insertError } = await supabase.from("documents").insert({
    workspace_id: input.workspaceId,
    project_id: input.projectId || null,
    folder: input.folder || "Général",
    name: file.name,
    file_type: fileTypeFromName(file.name),
    size_bytes: file.size,
    storage_path: path,
    uploaded_by: user?.id ?? null,
  });

  if (insertError) {
    await supabase.storage.from("documents").remove([path]);
    return { error: insertError.message };
  }

  revalidatePath("/app/documents");
  revalidatePath("/app");
  if (input.projectId) revalidatePath(`/app/projects/${input.projectId}`);
  return {};
}

export async function deleteDocumentAction(documentId: string, storagePathToRemove: string | null): Promise<ActionResult> {
  const supabase = createClient();

  if (storagePathToRemove) {
    await supabase.storage.from("documents").remove([storagePathToRemove]);
  }

  const { error } = await supabase.from("documents").delete().eq("id", documentId);
  if (error) return { error: "Impossible de supprimer ce document." };

  revalidatePath("/app/documents");
  return {};
}

export async function getDocumentDownloadUrlAction(storagePathToSign: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(storagePathToSign, 300);
  if (error) return null;
  return data.signedUrl;
}

export async function toggleDocumentVisibilityAction(documentId: string, visible: boolean): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("documents").update({ visible_to_client: visible }).eq("id", documentId);

  if (error) return { error: "Impossible de modifier la visibilité de ce document." };

  revalidatePath("/app/documents");
  return {};
}
