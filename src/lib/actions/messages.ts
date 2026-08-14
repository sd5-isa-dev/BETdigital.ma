"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";
import type { MessageSenderRole } from "@/types";

export async function sendProjectMessageAction(
  projectId: string,
  body: string,
  senderRole: MessageSenderRole
): Promise<ActionResult> {
  if (!body.trim()) return { error: "Le message ne peut pas être vide." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Non authentifié." };

  const { error } = await supabase.from("project_messages").insert({
    project_id: projectId,
    sender_id: user.id,
    sender_role: senderRole,
    body: body.trim(),
  });

  if (error) {
    return {
      error: error.message.includes("row-level security")
        ? "Vous n'avez pas accès à cette conversation."
        : error.message,
    };
  }

  revalidatePath(`/app/projects/${projectId}`);
  revalidatePath(`/client/projects/${projectId}`);
  return {};
}
