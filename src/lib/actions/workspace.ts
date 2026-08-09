"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

export async function updateWorkspaceNameAction(workspaceId: string, name: string): Promise<ActionResult> {
  if (!name.trim()) return { error: "Le nom de l'espace de travail est requis." };

  const supabase = createClient();
  const { error } = await supabase.from("workspaces").update({ name: name.trim() }).eq("id", workspaceId);

  if (error) return { error: "Vous n'avez pas les droits pour modifier cet espace de travail." };

  revalidatePath("/app", "layout");
  return {};
}

export async function updateMyProfileAction(fullName: string): Promise<ActionResult> {
  if (!fullName.trim()) return { error: "Le nom est requis." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non authentifié." };

  const { error } = await supabase.from("profiles").update({ full_name: fullName.trim() }).eq("id", user.id);
  if (error) return { error: error.message };

  revalidatePath("/app", "layout");
  return {};
}
