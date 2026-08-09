import { createClient } from "@/lib/supabase/server";
import type { StorageUsage } from "@/types";

export async function getStorageUsage(workspaceId: string): Promise<StorageUsage> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("workspace_storage_usage")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) {
    throw new Error(`Impossible de charger l'utilisation du stockage : ${error.message}`);
  }

  return (
    data ?? { workspace_id: workspaceId, documents_bytes: 0, plans_bytes: 0 }
  );
}

/**
 * Returns a short-lived signed URL for a private file, or null if the row
 * has no storage_path (e.g. seed/demo rows created without a real upload).
 */
export async function getSignedFileUrl(
  bucket: "documents" | "plans" | "avatars",
  path: string | null,
  expiresInSeconds = 3600
): Promise<string | null> {
  if (!path) return null;

  const supabase = createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);

  if (error) return null;
  return data.signedUrl;
}
