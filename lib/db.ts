import { Prisma, PrismaClient } from "@prisma/client";

// Reuse the client across hot reloads so dev mode does not exhaust connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function modelNameToDelegate(name: string): string {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

/** Hot reload can keep an outdated client after `prisma generate` until the dev server restarts. */
function isPrismaClientStale(client: PrismaClient): boolean {
  for (const modelName of Object.values(Prisma.ModelName)) {
    if (!(modelNameToDelegate(modelName) in client)) {
      return true;
    }
  }
  return false;
}

function getPrismaClient(): PrismaClient {
  let client = globalForPrisma.prisma;
  if (client && isPrismaClientStale(client)) {
    void client.$disconnect().catch(() => undefined);
    client = undefined;
    globalForPrisma.prisma = undefined;
  }
  if (!client) {
    client = new PrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = client;
    }
  }
  return client;
}

export const db = getPrismaClient();