import { ConfigurationError, ConflictError } from "@/lib/errors";

/**
 * Fail-closed billing gate: a task linked to a billing invoice may only be
 * completed when that invoice is actually paid AND bound to this task
 * (object_source="tasks", object_external_id=task.id). Tasks without an
 * invoiceId are not gated. When no task id is known yet (creating a task
 * directly in DONE — the id is generated at insert), only the paid status
 * can be checked; all update paths pass the id and get the binding check.
 * Failures surface as ConfigurationError (503) for infrastructure problems
 * and ConflictError (409) for an unpaid/unbound invoice.
 */
type InvoiceStatus = {
  status?: unknown;
  object_source?: unknown;
  object_external_id?: unknown;
};

async function fetchInvoiceStatus(invoiceId: string): Promise<InvoiceStatus | null> {
  const token = process.env.BILLING_SERVICE_TOKEN ?? "";
  if (!token) {
    throw new ConfigurationError("billing gate: BILLING_SERVICE_TOKEN не задан");
  }
  const baseUrl = (process.env.BILLING_URL ?? "http://billing:8000").replace(/\/+$/, "");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/invoices/${encodeURIComponent(invoiceId)}/status`, {
      headers: { "X-Service-Token": token },
      signal: AbortSignal.timeout(3000),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ConfigurationError(`billing gate: billing недоступен (${reason})`);
  }
  if (!response.ok) {
    throw new ConfigurationError(
      `billing gate: billing вернул HTTP ${response.status} при проверке счёта ${invoiceId}`,
    );
  }
  try {
    return (await response.json()) as InvoiceStatus | null;
  } catch {
    throw new ConfigurationError(`billing gate: некорректный ответ billing для счёта ${invoiceId}`);
  }
}

function assertPaidAndBound(parsed: InvoiceStatus | null, invoiceId: string, taskId?: string) {
  if (parsed?.status !== "paid") {
    throw new ConflictError(
      `billing gate: счёт ${invoiceId} не оплачен (status: ${parsed?.status ?? "unknown"})`,
    );
  }
  if (taskId) {
    const externalId =
      typeof parsed.object_external_id === "string" || typeof parsed.object_external_id === "number"
        ? String(parsed.object_external_id)
        : null;
    if (parsed.object_source !== "tasks" || externalId !== taskId) {
      throw new ConflictError("billing gate: invoice is not bound to this task");
    }
  }
}

export async function assertTaskPayable(task: {
  id?: string | null;
  invoiceId?: string | null;
}): Promise<void> {
  const invoiceId = task.invoiceId?.trim();
  if (!invoiceId) {
    return;
  }
  const parsed = await fetchInvoiceStatus(invoiceId);
  assertPaidAndBound(parsed, invoiceId, task.id?.trim());
}
