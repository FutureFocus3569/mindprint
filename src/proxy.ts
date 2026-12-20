import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Early-preview gate. When PREVIEW_PASSWORD is set (for example on Vercel),
 * every page asks for that password using the browser's built-in sign-in box.
 * Remove the variable to open the site to everyone.
 */
export function proxy(request: NextRequest) {
  const password = process.env.PREVIEW_PASSWORD;
  if (!password) return NextResponse.next();

  const header = request.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const given = decoded.slice(decoded.indexOf(":") + 1);
      if (given === password) return NextResponse.next();
    } catch {
      // fall through to the challenge
    }
  }

  return new NextResponse("This early preview of Mindprint is private.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Mindprint preview", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/).*)"],
};
