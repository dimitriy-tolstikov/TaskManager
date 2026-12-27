import { createHash, timingSafeEqual } from "node:crypto";

/** Service token shared with sibling services (billing/portal). Primary env is BILLING_SERVICE_TOKEN, PORTAL_SERVICE_TOKEN is the fallback. */
export function getServiceToken(): string | null {
  const token = process.env.BILLING_SERVICE_TOKEN ?? process.env.PORTAL_SERVICE_TOKEN;
  return token && token.length > 0 ? token : null;
}

export type ServiceTokenCheck = "ok" | "missing" | "mismatch" | "unset";

/** Timing-safe comparison via fixed-length digests (no length leak, no throw on different lengths). */
export function checkServiceToken(provided: string | null | undefined): ServiceTokenCheck {
  const expected = getServiceToken();
  if (!expected) {
    return "unset";
  }
  if (!provided) {
    return "missing";
  }
  const providedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(providedDigest, expectedDigest) ? "ok" : "mismatch";
}

export function isValidServiceToken(provided: string | null | undefined): boolean {
  return checkServiceToken(provided) === "ok";
}
