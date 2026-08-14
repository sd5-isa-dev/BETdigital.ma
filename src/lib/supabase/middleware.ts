import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIX = "/app";
const CLIENT_PROTECTED_PREFIXES = ["/client/dashboard", "/client/projects"];
const AUTH_PREFIX = "/auth";
const CLIENT_AUTH_PREFIXES = ["/client/signin", "/client/signup"];

/**
 * Refreshes the Supabase session cookie on every request and enforces
 * route protection:
 *  - unauthenticated users hitting /app/*                  → /auth/signin
 *  - unauthenticated users hitting protected /client/* routes → /client/signin
 *  - authenticated users hitting /auth/signin|up            → /app
 *  - authenticated users hitting /client/signin|up          → /client/dashboard
 * This mirrors what the previous Clerk middleware did, but with Supabase.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtectedRoute = pathname.startsWith(PROTECTED_PREFIX);
  const isAuthRoute = pathname.startsWith(AUTH_PREFIX) && pathname !== "/auth/callback";
  const isClientProtectedRoute = CLIENT_PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isClientAuthRoute = CLIENT_AUTH_PREFIXES.some((p) => pathname.startsWith(p));

  if (!user && isProtectedRoute) {
    const redirectUrl = new URL("/auth/signin", request.url);
    redirectUrl.searchParams.set("redirect_to", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (!user && isClientProtectedRoute) {
    const redirectUrl = new URL("/client/signin", request.url);
    redirectUrl.searchParams.set("redirect_to", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL("/app", request.url));
  }

  if (user && isClientAuthRoute) {
    return NextResponse.redirect(new URL("/client/dashboard", request.url));
  }

  return response;
}
