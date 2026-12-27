type LogFields = Record<string, unknown>;

/** JSON-safe replacer: survives cycles, BigInt and nested Errors instead of throwing. */
function replacer(key: string, value: unknown): unknown {
  if (value instanceof Error) {
    return { message: value.message, stack: value.stack };
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  void key;
  return value;
}

function stringify(entry: Record<string, unknown>): string {
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(entry, (key, value: unknown) => {
      if (value !== null && typeof value === "object") {
        if (value instanceof Error || value instanceof Date) {
          return replacer(key, value);
        }
        if (seen.has(value)) {
          return "[Circular]";
        }
        seen.add(value);
      }
      return replacer(key, value);
    });
  } catch (error: unknown) {
    // Last resort: logging must never crash the caller.
    return JSON.stringify({
      ts: new Date().toISOString(),
      level: "error",
      event: "logger.stringify_failed",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * One JSON line to stdout: {ts, level, event, ...fields}.
 * Callers must not pass secrets (tokens, passwords, SESSION_SECRET, mail bodies) — ids/statuses/counters only.
 */
export function logEvent(event: string, fields: LogFields = {}): void {
  process.stdout.write(
    `${stringify({ ts: new Date().toISOString(), level: "info", event, ...fields })}\n`,
  );
}

export function logError(event: string, err: unknown, fields: LogFields = {}): void {
  const error =
    err instanceof Error ? { message: err.message, stack: err.stack } : { message: String(err) };
  process.stderr.write(
    `${stringify({ ts: new Date().toISOString(), level: "error", event, error, ...fields })}\n`,
  );
}
