import { cookies } from "next/headers";

import { verifyApiKey } from "@/lib/services/apiKeyService";
import {
  createSessionToken,
  SESSION_MAX_AGE_SEC,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/sessionToken";

export { createSessionToken, SESSION_MAX_AGE_SEC, verifySessionToken, type SessionPayload };

export const SESSION_COOKIE = "session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: SESSION_MAX_AGE_SEC,
  path: "/",
};

function bearerToken(request?: Request): string | undefined {
  const header = request?.headers.get("authorization");
  if (!header?.toLowerCase().startsWith("bearer ")) {
    return undefined;
  }
  return header.slice(7).trim();
}

export async function getSession(request?: Request): Promise<SessionPayload | null> {
  const store = await cookies();
  const cookieToken = store.get(SESSION_COOKIE)?.value;
  if (cookieToken) {
    return verifySessionToken(cookieToken);
  }

  const token = bearerToken(request);
  if (!token) {
    return null;
  }
  if (token.startsWith("sk_")) {
    return verifyApiKey(token);
  }
  return verifySessionToken(token);
}
