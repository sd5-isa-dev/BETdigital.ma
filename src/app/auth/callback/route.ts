import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const isClientFlow = next.startsWith("/client");

      // Join any workspace(s) invited via email; otherwise stand up a new one
      // the first time this person ever completes auth (e.g. OAuth sign-up
      // with no prior password sign-up flow to have created it already).
      // Skipped for the client-portal flow — a client is never a workspace
      // member and should never get a company workspace auto-created.
      if (!isClientFlow) {
        await supabase.rpc("accept_pending_invitations");

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: membership } = await supabase
            .from("workspace_members")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (!membership) {
            const fallbackName =
              (user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? user.email?.split("@")[0] ?? "Mon";
            await supabase.rpc("create_workspace_with_owner", {
              _name: `Espace de ${fallbackName}`,
              _job_title: null,
              _department: null,
            });
          }
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/signin?error=auth_callback_failed`);
}
