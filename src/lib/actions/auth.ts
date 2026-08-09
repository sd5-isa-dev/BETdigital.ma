"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface ActionResult {
  error?: string;
}

export async function signInAction(
  values: { email: string; password: string },
  redirectTo?: string
): Promise<ActionResult> {
  const supabase = createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: values.email,
    password: values.password,
  });

  if (error) {
    return { error: error.message === "Invalid login credentials" ? "Email ou mot de passe incorrect." : error.message };
  }

  redirect(redirectTo && redirectTo.startsWith("/") ? redirectTo : "/app");
}

export async function signUpAction(values: {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  jobTitle?: string;
}): Promise<ActionResult> {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { full_name: values.fullName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is required, there's no session yet — nothing more
  // we can do server-side until the user clicks the confirmation link.
  if (!data.session) {
    return {};
  }

  // Join any workspace(s) they were invited to; otherwise stand up a new one.
  await supabase.rpc("accept_pending_invitations");

  const { data: existingMembership } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("user_id", data.user!.id)
    .maybeSingle();

  if (!existingMembership) {
    await supabase.rpc("create_workspace_with_owner", {
      _name: values.companyName,
      _job_title: values.jobTitle ?? null,
      _department: null,
    });
  }

  redirect("/app");
}

export async function verifySignupOtpAction(values: {
  email: string;
  token: string;
  companyName: string;
  jobTitle?: string;
}): Promise<ActionResult> {
  const supabase = createClient();

  const { data, error } = await supabase.auth.verifyOtp({
    email: values.email,
    token: values.token,
    type: "signup",
  });

  if (error) {
    return {
      error:
        error.message === "Token has expired or is invalid"
          ? "Code invalide ou expiré. Demandez-en un nouveau."
          : error.message,
    };
  }

  // Same post-confirmation bootstrap as /auth/callback: join any pending
  // invitations, otherwise stand up the workspace with the name entered
  // at signup (kept in client state across the two steps, since there's
  // no session yet to persist it server-side until this point).
  await supabase.rpc("accept_pending_invitations");

  const { data: existingMembership } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("user_id", data.user!.id)
    .maybeSingle();

  if (!existingMembership) {
    await supabase.rpc("create_workspace_with_owner", {
      _name: values.companyName,
      _job_title: values.jobTitle ?? null,
      _department: null,
    });
  }

  redirect("/app");
}

export async function resendSignupOtpAction(email: string): Promise<ActionResult> {
  const supabase = createClient();

  const { error } = await supabase.auth.resend({ type: "signup", email });

  if (error) {
    return {
      error:
        error.message.includes("after")
          ? "Merci de patienter avant de redemander un code."
          : error.message,
    };
  }

  return {};
}

export async function signOutAction(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/auth/signin");
}

export async function requestPasswordResetAction(email: string): Promise<ActionResult> {
  const supabase = createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback?next=/auth/update-password`,
  });

  if (error) return { error: error.message };
  return {};
}
