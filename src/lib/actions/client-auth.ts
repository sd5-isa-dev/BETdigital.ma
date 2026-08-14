"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/auth";

export async function clientSignUpAction(values: {
  email: string;
  password: string;
  fullName: string;
}): Promise<ActionResult> {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { full_name: values.fullName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback?next=/client/dashboard`,
    },
  });

  if (error) return { error: error.message };

  // No session yet (email confirmation required) — nothing more to do here.
  if (!data.session) return {};

  redirect("/client/dashboard");
}
