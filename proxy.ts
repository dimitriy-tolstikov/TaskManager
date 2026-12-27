import { NextResponse, type NextRequest } from "next/server";

import {
  createSessionToken,
  SESSION_COOKIE,
  sessionCookieOptions,
  verifySessionToken,
} from "@/lib/auth";
import { isValidServiceToken } from "@/lib/serviceToken";

const PUBLIC_PATHS = ["/login", "/register"];

/** Service-to-service picker: session auth is bypassed only with a valid service token. */
const SERVICE_PICKER_PATH = "/api/service/tasks/picker";

function isPublicPath(pathname: string, request: NextRequest): boolean {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    pathname === "/api/health" ||
    pathname.startsWith("/api/auth/") ||
    (pathname === SERVICE_PICKER_PATH &&
      isValidServiceToken(request.headers.get("x-service-token")))
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session && !isPublicPath(pathname, request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session && PUBLIC_PATHS.includes(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  const response = NextResponse.next();
  if (session) {
    // Sliding session: any activity re-issues the cookie with a fresh maxAge.
    const freshToken = await createSessionToken(session);
    response.cookies.set(SESSION_COOKIE, freshToken, sessionCookieOptions);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js).*)"],
};
