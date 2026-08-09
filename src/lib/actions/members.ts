"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/actions/auth";
import type { MemberRole } from "@/types";

export async function inviteMemberAction(
  workspaceId: string,
  email: string,
  role: MemberRole
): Promise<ActionResult> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !trimmedEmail.includes("@")) {
    return { error: "Adresse email invalide." };
  }

  const supabase = createClient();
  const { error } = await supabase.rpc("invite_member", {
    _workspace_id: workspaceId,
    _email: trimmedEmail,
    _role: role,
  });

  if (error) {
    return {
      error: error.message.includes("Not authorized")
        ? "Seuls les administrateurs peuvent inviter des membres."
        : error.message,
    };
  }

  // Best-effort: actually deliver an invite email via Supabase Auth. If the
  // address already has an account, or SMTP isn't configured yet, the
  // pending row we just created is still the source of truth — the person
  // joins automatically on their next sign-in.
  try {
    const admin = createAdminClient();
    await admin.auth.admin.inviteUserByEmail(trimmedEmail, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback`,
    });
  } catch {
    // Non-fatal — see comment above.
  }

  revalidatePath("/app/team");
  revalidatePath("/app");
  return {};
}

export async function revokeInvitationAction(invitationId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.rpc("revoke_invitation", { _invitation_id: invitationId });

  if (error) return { error: "Seuls les administrateurs peuvent annuler une invitation." };

  revalidatePath("/app/team");
  return {};
}

export async function updateMemberAction(
  memberId: string,
  updates: { role?: MemberRole; job_title?: string; department?: string }
): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("workspace_members").update(updates).eq("id", memberId);

  if (error) return { error: "Seuls les administrateurs peuvent modifier un membre." };

  revalidatePath("/app/team");
  return {};
}

export async function removeMemberAction(memberId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("workspace_members").delete().eq("id", memberId);

  if (error) return { error: "Impossible de retirer ce membre." };

  revalidatePath("/app/team");
  return {};
}
