import { beforeEach, describe, expect, it } from "vitest";

import { UnauthorizedError } from "@/lib/errors";
import { createSessionToken } from "@/lib/sessionToken";

import { resolveSession } from "../src/auth/resolveSession.js";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  Object.assign(process.env, ORIGINAL_ENV);
  process.env.SESSION_SECRET = "test-secret-at-least-32-chars-long!!";
  delete process.env.TASKMANAGER_BEARER_TOKEN;
  delete process.env.TASKMANAGER_USER_ID;
});

describe("resolveSession", () => {
  it("rejects when no token or dev user", async () => {
    await expect(resolveSession()).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("accepts TASKMANAGER_BEARER_TOKEN", async () => {
    const token = await createSessionToken({ userId: "u1", email: "a@b.c" });
    process.env.TASKMANAGER_BEARER_TOKEN = token;
    const session = await resolveSession();
    expect(session.userId).toBe("u1");
  });

  it("accepts TASKMANAGER_USER_ID in dev", async () => {
    process.env.TASKMANAGER_USER_ID = "dev-user";
    const session = await resolveSession();
    expect(session.userId).toBe("dev-user");
  });
});
