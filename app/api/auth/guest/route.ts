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
export async function GET(request: NextRequest) {
  const email = request.headers.get("x-auth-user-email");
  if (!email) {
    return NextResponse.redirect(new URL("/login", request.url));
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
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return response;
}
