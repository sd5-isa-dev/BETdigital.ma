import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client. Bypasses Row Level Security entirely.
 *
 * SERVER-ONLY. Never import this from a Client Component or expose
 * SUPABASE_SERVICE_ROLE_KEY to the browser. Use only inside Server Actions
 * or Route Handlers, and only for operations that genuinely require
 * elevated privilege (e.g. supabase.auth.admin.inviteUserByEmail).
 *
 * Every write this client performs must still be gated by an explicit
 * authorization check in application code (see src/lib/actions), since RLS
 * will not protect you here.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
        "The admin client must never run without both configured."
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
