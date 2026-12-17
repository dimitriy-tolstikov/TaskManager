import { createHash, randomBytes } from "node:crypto";

import type { ApiKey } from "@prisma/client";

import { db } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { SessionPayload } from "@/lib/sessionToken";
import type { CreateApiKeyInput } from "@/lib/validation/apiKeys";

const KEY_PREFIX = "sk_";

function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey).digest("hex");
}

function generateRawKey(): string {
  return `${KEY_PREFIX}${randomBytes(24).toString("base64url")}`;
}

export interface ApiKeyListItem {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
}

export interface CreatedApiKey extends ApiKeyListItem {
  key: string;
}

function toListItem(row: ApiKey): ApiKeyListItem {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    createdAt: row.createdAt.toISOString(),
  };
}

export function listApiKeys(userId: string): Promise<ApiKeyListItem[]> {
  return db.apiKey
    .findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    })
    .then((rows) => rows.map(toListItem));
}

export async function createApiKey(
  userId: string,
  input: CreateApiKeyInput,
): Promise<CreatedApiKey> {
  const rawKey = generateRawKey();
  const row = await db.apiKey.create({
    data: {
      userId,
      name: input.name.trim(),
      prefix: rawKey.slice(0, 12),
      keyHash: hashApiKey(rawKey),
    },
  });
  return { ...toListItem(row), key: rawKey };
}

export async function revokeApiKey(userId: string, id: string): Promise<void> {
  const row = await db.apiKey.findFirst({ where: { id, userId } });
  if (!row) {
    throw new NotFoundError("API-ключ не найден");
  }
  await db.apiKey.delete({ where: { id: row.id } });
}

export async function verifyApiKey(rawKey: string): Promise<SessionPayload | null> {
  if (!rawKey.startsWith(KEY_PREFIX)) {
    return null;
  }
  const row = await db.apiKey.findUnique({
    where: { keyHash: hashApiKey(rawKey) },
    include: { user: { select: { id: true, email: true } } },
  });
  if (!row) {
    return null;
  }
  return { userId: row.user.id, email: row.user.email };
}
