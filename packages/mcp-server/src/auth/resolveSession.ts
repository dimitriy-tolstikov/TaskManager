import { UnauthorizedError } from "@/lib/errors";
import { verifyApiKey } from "@/lib/services/apiKeyService";
import { verifySessionToken, type SessionPayload } from "@/lib/sessionToken";

let devWarningLogged = false;

export async function resolveSession(bearerToken?: string): Promise<SessionPayload> {
  const token = bearerToken?.trim() || process.env.TASKMANAGER_BEARER_TOKEN?.trim();
  if (token) {
    if (token.startsWith("sk_")) {
      const apiPayload = await verifyApiKey(token);
      if (!apiPayload) {
        throw new UnauthorizedError("Требуется вход");
      }
      return apiPayload;
    }
    const payload = await verifySessionToken(token);
    if (!payload) {
      throw new UnauthorizedError("Требуется вход");
    }
    return payload;
  }

  const devUserId = process.env.TASKMANAGER_USER_ID?.trim();
  if (devUserId) {
    if (!devWarningLogged) {
      console.warn(
        "[taskmanager-mcp] TASKMANAGER_USER_ID is set — auth bypass for local dev only. Do not use in production.",
      );
      devWarningLogged = true;
    }
    return { userId: devUserId, email: "dev-local@taskmanager" };
  }

  throw new UnauthorizedError("Требуется вход");
}
