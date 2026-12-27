import { randomBytes } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { registerUser, type AuthUser } from "@/lib/services/authService";

/**
 * Гостевой вход по заголовкам gateway (Traefik forwardAuth -> modules/auth).
 * Заголовки ставит только прокси: порт приложения наружу не опубликован,
 * подделать X-Auth-User-* извне нельзя. Гость без сессии в TaskManager
 * создаётся автоматически (синтетический email), дальше — обычная сессия.
 */
function publicUrl(request: NextRequest, path: string): URL {
  // request.url внутри контейнера смотрит в 0.0.0.0:3000 (HOSTNAME env) — собираем от заголовков прокси.
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  return new URL(`${proto}://${host}${path}`);
}

export async function GET(request: NextRequest) {
  const email = request.headers.get("x-auth-user-email");
  if (!email) {
    return NextResponse.redirect(publicUrl(request, "/login"));
  }
  const name = request.headers.get("x-auth-user-name") || "Гость";

  let user: AuthUser | null = await db.user.findUnique({ where: { email } });
  if (!user) {
    user = await registerUser({
      email,
      name,
      password: randomBytes(24).toString("hex"),
    });
  }

  const token = await createSessionToken({ userId: user.id, email: user.email });
  const response = NextResponse.redirect(publicUrl(request, "/"));
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
