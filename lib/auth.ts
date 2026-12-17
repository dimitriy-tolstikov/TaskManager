import { cookies } from "next/headers";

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

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}
