import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { unauthorizedResponse } from "@/lib/http";
import { logError } from "@/lib/logger";
import { getServiceToken } from "@/lib/serviceToken";

const EMPTY_PICKER = { items: [], total: 0 } as const;

function isPickerBody(body: unknown): body is { items: unknown[]; total: number } {
  return (
    typeof body === "object" &&
    body !== null &&
    Array.isArray((body as { items?: unknown }).items) &&
    typeof (body as { total?: unknown }).total === "number"
  );
}

async function fetchBillingInvoices(request: Request, token: string) {
  const params = new URL(request.url).searchParams;
  const upstream = new URLSearchParams();
  if (params.get("q")) upstream.set("q", params.get("q") as string);
  if (params.get("status")) upstream.set("status", params.get("status") as string);
  const query = upstream.toString();
  const baseUrl = (process.env.BILLING_URL ?? "http://billing:8000").replace(/\/+$/, "");
  const response = await fetch(
    `${baseUrl}/api/service/invoices/picker${query ? `?${query}` : ""}`,
    {
      headers: { "X-Service-Token": token },
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) {
    throw new Error(`billing returned HTTP ${response.status} for invoices picker`);
  }
  const body: unknown = await response.json();
  if (!isPickerBody(body)) {
    throw new Error("unexpected billing picker response shape");
  }
  return body;
}

/**
 * Browser-facing proxy to billing's invoice picker. Requires a normal
 * TaskManager session; the service token is attached server-side only and
 * never exposed to the browser. Any upstream failure degrades gracefully
 * to an empty picker so the task form stays usable.
 */
export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return unauthorizedResponse();
  }
  const token = getServiceToken();
  if (!token) {
    logError("billing-invoices.token_missing", new Error("service token env is not set"));
    return NextResponse.json(EMPTY_PICKER);
  }
  try {
    return NextResponse.json(await fetchBillingInvoices(request, token));
  } catch (error) {
    logError("billing-invoices.fetch_failed", error);
    return NextResponse.json(EMPTY_PICKER);
  }
}
