import { PrismaClient } from "@prisma/client";

import { processMorningDigests } from "../../lib/services/digestService";
import { processGoalClosingPushes } from "../../lib/services/goalPushService";
import { processDeadlineNotifications } from "../../lib/services/deadlineNotificationService";
import { processDueReminders } from "../../lib/services/reminderService";

const prisma = new PrismaClient();
const TICK_INTERVAL_MS = 60_000;

async function tick(): Promise<void> {
  const [remindersSent, digestsSent, goalPushesSent, deadlineSent] = await Promise.all([
    processDueReminders(),
    processMorningDigests(),
    processGoalClosingPushes(),
    processDeadlineNotifications(),
  ]);
  console.log(
    `[worker] tick ${new Date().toISOString()} remindersSent=${remindersSent} digestsSent=${digestsSent} goalPushesSent=${goalPushesSent} deadlineSent=${deadlineSent}`,
  );
}

async function main(): Promise<void> {
  await prisma.$connect();
  console.log("[worker] connected to database, scheduler started");
  await tick();
  setInterval(() => {
    tick().catch((error: unknown) => {
      console.error("[worker] tick failed", error);
    });
  }, TICK_INTERVAL_MS);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

async function shutdown(): Promise<void> {
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error("[worker] fatal", error);
  process.exit(1);
});
