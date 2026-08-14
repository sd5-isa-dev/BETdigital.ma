import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ClientContext, WorkspaceContext } from "@/types";

/**
 * Resolves the signed-in user's workspace + membership row.
 *
 * Called once in `src/app/(main)/app/layout.tsx`. If the user has no
 * workspace yet (first login, no invitation matched), sends them to the
 * onboarding screen instead of crashing the dashboard.
 */
export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/signin");
  }

  // Join any workspace(s) invited via email that hasn't been accepted yet.
  await supabase.rpc("accept_pending_invitations");

  const { data: member, error } = await supabase
    .from("workspace_members")
    .select(
      `id, workspace_id, user_id, role, job_title, department, status, last_active_at, joined_at,
       workspace:workspaces(*)`
    )
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Impossible de charger l'espace de travail : ${error.message}`);
  }

  if (!member || !member.workspace) {
    redirect("/onboarding");
  }

  const workspace = Array.isArray(member.workspace) ? member.workspace[0] : member.workspace;

  return {
    workspace,
    member: {
      id: member.id,
      workspace_id: member.workspace_id,
      user_id: member.user_id,
      role: member.role,
      job_title: member.job_title,
      department: member.department,
      status: member.status,
      last_active_at: member.last_active_at,
      joined_at: member.joined_at,
      profile: null,
    },
  };
}

/**
 * Resolves the signed-in user for the client portal (`/client/*`). Unlike
 * `requireWorkspaceContext`, this does NOT require — or look up — any
 * workspace membership, since a client is never a workspace_member. It only
 * guarantees the person is authenticated and has a profile row.
 */
export async function requireClientUser(): Promise<ClientContext> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/client/signin");
  }

  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  if (error || !profile) {
    throw new Error("Impossible de charger votre profil.");
  }

  return { profile, email: user.email ?? "" };
}
