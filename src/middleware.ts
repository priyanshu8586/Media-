import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const isDev = process.env.NODE_ENV !== "production";

function buildCsp(nonce: string): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co${isDev ? " ws://localhost:*" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];
  if (!isDev) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

const AUTH_PAGES = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const path = request.nextUrl.pathname;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const needsAuthCheck = path.startsWith("/dashboard") || AUTH_PAGES.includes(path);

  if (needsAuthCheck) {
    if (!url || !anon) {
      // Accounts are not configured: dashboard is unavailable, send people to the explainer on /login.
      if (path.startsWith("/dashboard")) {
        const redirect = NextResponse.redirect(new URL("/login", request.url));
        redirect.headers.set("Content-Security-Policy", csp);
        return redirect;
      }
    } else {
      const supabase = createServerClient(url, anon, {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
            for (const { name, value } of list) request.cookies.set(name, value);
            response = NextResponse.next({ request: { headers: requestHeaders } });
            for (const { name, value, options } of list) response.cookies.set(name, value, options);
          },
        },
      });
      const { data } = await supabase.auth.getUser();
      const user = data.user;

      const redirectTo = (target: string) => {
        const redirect = NextResponse.redirect(new URL(target, request.url));
        for (const c of response.cookies.getAll()) redirect.cookies.set(c);
        redirect.headers.set("Content-Security-Policy", csp);
        return redirect;
      };

      if (!user && path.startsWith("/dashboard")) {
        return redirectTo(`/login?next=${encodeURIComponent(path)}`);
      }
      if (user && AUTH_PAGES.includes(path)) return redirectTo("/dashboard");
    }
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|theme-init.js|icon.svg|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
