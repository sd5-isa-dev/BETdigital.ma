"use server";

import { createClient } from "@/lib/supabase/server";

export async function getFileDownloadUrlAction(
  bucket: "documents" | "plans",
  storagePath: string
): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(storagePath, 300);
  if (error) return null;
  return data.signedUrl;
}
