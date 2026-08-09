import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client for use on the server: Server Components, Server Actions,
 * and Route Handlers. Reads/writes the auth session via Next.js cookies().
 *
 * Note: calling `.set()`/`.remove()` from a Server Component (not a Server
 * Action or Route Handler) throws — Next.js forbids mutating cookies outside
 * those contexts. We swallow that specific case because `middleware.ts`
 * already refreshes the session on every request, so a Server Component
 * failing to persist a refreshed cookie is not a correctness issue.
 */
export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Called from a Server Component — middleware handles refresh.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: "", ...options });
          } catch {
            // Called from a Server Component — middleware handles refresh.
          }
        },
      },
    }
  );
}
