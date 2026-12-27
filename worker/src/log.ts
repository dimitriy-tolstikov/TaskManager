type LogFields = Record<string, unknown>;

/** Minimal JSON logger for the worker (mirrors lib/logger.ts; worker stays runnable standalone). */
function stringify(entry: Record<string, unknown>): string {
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(entry, (_key, value: unknown) => {
      if (value instanceof Error) {
        return { message: value.message, stack: value.stack };
      }
      if (typeof value === "bigint") {
        return value.toString();
      }
      if (value !== null && typeof value === "object" && !(value instanceof Date)) {
        if (seen.has(value)) {
          return "[Circular]";
        }
        seen.add(value);
      }
      return value;
    });
  } catch {
    return JSON.stringify({
      service: "worker",
      level: "error",
      event: "logger.stringify_failed",
      ts: new Date().toISOString(),
    });
  }
}

export function logWorker(event: string, fields: LogFields = {}): void {
  process.stdout.write(
    `${stringify({ service: "worker", level: "info", event, ts: new Date().toISOString(), ...fields })}\n`,
  );
}

export function logWorkerError(event: string, error: unknown, fields: LogFields = {}): void {
  const err =
    error instanceof Error
      ? { message: error.message, stack: error.stack }
      : { message: String(error) };
  process.stderr.write(
    `${stringify({ service: "worker", level: "error", event, ts: new Date().toISOString(), error: err, ...fields })}\n`,
  );
}
