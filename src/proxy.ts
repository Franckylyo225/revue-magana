import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSION } from "@/lib/cookie";

/** Premier filtre seulement : la session est vérifiée en base par chaque page et chaque action. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (/^\/admin\/(connexion|invitation)(\/|$)/.test(pathname)) return NextResponse.next();
  // Une action refusée doit renvoyer son message, pas une redirection qui ferait perdre la saisie.
  if (req.headers.has("next-action")) return NextResponse.next();
  if (!req.cookies.has(COOKIE_SESSION)) return NextResponse.redirect(new URL("/admin/connexion", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/admin", "/admin/:path*"] };
