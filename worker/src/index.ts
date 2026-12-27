import { PrismaClient } from "@prisma/client";

import { logWorker, logWorkerError } from "./log";
import { processDeadlineNotifications } from "../../lib/services/deadlineNotificationService";
import { processMorningDigests } from "../../lib/services/digestService";
import { processGoalClosingPushes } from "../../lib/services/goalPushService";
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
  logWorker("worker.tick", { remindersSent, digestsSent, goalPushesSent, deadlineSent });
}

async function main(): Promise<void> {
  await prisma.$connect();
  logWorker("worker.started");
  await tick();
  setInterval(() => {
    tick().catch((error: unknown) => {
      logWorkerError("worker.tick_failed", error);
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
  logWorkerError("worker.fatal", error);
  process.exit(1);
});
