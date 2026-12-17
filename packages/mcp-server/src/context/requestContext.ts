import { ValidationError } from "@/lib/errors";
import type { SessionPayload } from "@/lib/sessionToken";

import { resolveSession } from "../auth/resolveSession.js";

const MAX_CALLS_PER_MINUTE = 120;
const MAX_CREATES_PER_MINUTE = 30;
const CREATE_TOOL_PREFIX = "taskmanager_create_";

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

function prune(bucket: Bucket, now: number, windowMs: number) {
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
}

function checkLimit(key: string, max: number, now = Date.now()): void {
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }
  prune(bucket, now, 60_000);
  if (bucket.timestamps.length >= max) {
    throw new ValidationError("Превышен лимит запросов — подождите минуту");
  }
  bucket.timestamps.push(now);
}

export function checkRateLimit(userId: string, toolName: string): void {
  const now = Date.now();
  checkLimit(`${userId}:all`, MAX_CALLS_PER_MINUTE, now);
  if (toolName.startsWith(CREATE_TOOL_PREFIX)) {
    checkLimit(`${userId}:create`, MAX_CREATES_PER_MINUTE, now);
  }
}

export async function withSession(bearerToken?: string): Promise<SessionPayload> {
  return resolveSession(bearerToken);
}

export function deletesAllowed(): boolean {
  return process.env.TASKMANAGER_ALLOW_DELETE !== "false";
}
