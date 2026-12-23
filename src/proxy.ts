import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { AUTH_ENABLED, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { MINDPRINT_PATHS, SITE } from "@/lib/site";

/**
 * 1. Early-preview gate. When PREVIEW_PASSWORD is set (for example on Vercel),
 *    every page asks for that password using the browser's built-in sign-in box.
 * 2. While Mindprint is hidden, its pages go to the home page, and the member
 *    area opens straight into the community.
 * 3. Keeps a signed-in member's session fresh.
 */
export async function proxy(request: NextRequest) {
  const password = process.env.PREVIEW_PASSWORD;
  if (password && !passes(request, password)) {
    return new NextResponse(`This early preview of ${SITE.name} is private.`, {
      status: 401,
      headers: { "WWW-Authenticate": `Basic realm="${SITE.name} preview", charset="UTF-8"` },
    });
  }
  if (!SITE.mindprint) {
    const path = request.nextUrl.pathname;
    const to = path === "/member" ? "/member/community" : MINDPRINT_PATHS.some((p) => path === p || path.startsWith(`${p}/`)) ? "/" : null;
    if (to) return NextResponse.redirect(new URL(to, request.url));
  }
  if (!AUTH_ENABLED) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

function passes(request: NextRequest, password: string) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6));
    return decoded.slice(decoded.indexOf(":") + 1) === password;
  } catch {
    return false;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|.*\\.(?:svg|png|jpg|webp)$).*)"],
};
