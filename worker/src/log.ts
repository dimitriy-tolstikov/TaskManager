type LogFields = Record<string, unknown>;

export function logWorker(event: string, fields: LogFields = {}): void {
  console.log(
    JSON.stringify({
      service: "worker",
      event,
      ts: new Date().toISOString(),
      ...fields,
    }),
  );
}

export function logWorkerError(event: string, error: unknown, fields: LogFields = {}): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    JSON.stringify({
      service: "worker",
      event,
      level: "error",
      ts: new Date().toISOString(),
      error: message,
      ...fields,
    }),
  );
}
