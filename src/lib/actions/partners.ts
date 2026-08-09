"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

export interface CreatePartnerInput {
  workspaceId: string;
  name: string;
  category?: string;
  contactName?: string;
  email?: string;
  phone?: string;
}

export async function createPartnerAction(input: CreatePartnerInput): Promise<ActionResult> {
  if (!input.name.trim()) return { error: "Le nom du partenaire est requis." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("partners").insert({
    workspace_id: input.workspaceId,
    name: input.name.trim(),
    category: input.category?.trim() || null,
    contact_name: input.contactName?.trim() || null,
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    created_by: user?.id ?? null,
  });

  if (error) {
    return {
      error: error.message.includes("row-level security")
        ? "Vous n'avez pas les droits pour ajouter un partenaire."
        : error.message,
    };
  }

  revalidatePath("/app/partners");
  return {};
}

export async function deletePartnerAction(partnerId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("partners").delete().eq("id", partnerId);
  if (error) return { error: "Impossible de supprimer ce partenaire." };

  revalidatePath("/app/partners");
  return {};
}
