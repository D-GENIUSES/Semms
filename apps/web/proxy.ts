import { type NextRequest, NextResponse } from "next/server";
import { NEW_ORIGIN, oldAddressAction, SAVE_FIRST } from "@/lib/site-move";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const action = oldAddressAction({
    host: request.headers.get("host"), method: request.method, path: pathname,
    agent: request.headers.get("user-agent"), saveFirst: request.cookies.has(SAVE_FIRST),
  });
  if (action === "forward") return NextResponse.redirect(new URL(pathname + search, NEW_ORIGIN), 308);
  if (action === "moved") {
    const response = NextResponse.rewrite(new URL("/moved", request.url));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (["/sitemap.xml", "/robots.txt"].includes(request.nextUrl.pathname)) return NextResponse.next();
  // Anonymous public visits can skip auth. Returning users must refresh here,
  // before Server Components read cookies that they cannot persist themselves.
  const hasSessionCookie = request.cookies.getAll().some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name));
  if (!hasSessionCookie && (["/", "/home", "/sign-in", "/sign-up", "/verify", "/recover", "/reset-password", "/about", "/privacy", "/terms", "/offline", "/courses", "/q"].includes(request.nextUrl.pathname)
    || request.nextUrl.pathname.startsWith("/courses/")
    || request.nextUrl.pathname.startsWith("/q/"))) return NextResponse.next();
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|push-sw.js|push/|favicon.ico|icon.svg|apple-icon.png|opengraph-image|twitter-image|manifest.webmanifest|brand/|icons/|sounds/|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
