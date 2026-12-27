import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { assertTaskPayable } from "@/lib/billingGate";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  process.env.BILLING_SERVICE_TOKEN = "test-token";
  delete process.env.BILLING_URL;
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.BILLING_SERVICE_TOKEN;
  delete process.env.BILLING_URL;
});

describe("assertTaskPayable", () => {
  it("passes without HTTP when there is no invoiceId", async () => {
    await assertTaskPayable({});
    await assertTaskPayable({ invoiceId: null });
    await assertTaskPayable({ invoiceId: "   " });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes when the invoice is paid, sending the service token", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: "inv-1", status: "paid" }));

    await assertTaskPayable({ invoiceId: "inv-1" });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://billing:8000/api/invoices/inv-1/status",
      expect.objectContaining({ headers: { "X-Service-Token": "test-token" } }),
    );
  });

  it("passes when paid and bound to this task", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        id: "inv-1",
        status: "paid",
        object_source: "tasks",
        object_external_id: "task-1",
      }),
    );

    await assertTaskPayable({ id: "task-1", invoiceId: "inv-1" });
  });

  it("rejects when paid but bound to another task", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: "paid", object_source: "tasks", object_external_id: "task-2" }),
    );

    await expect(assertTaskPayable({ id: "task-1", invoiceId: "inv-1" })).rejects.toThrow(
      /invoice is not bound to this task/,
    );
  });

  it("rejects when paid but bound to another source", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: "paid", object_source: "warehouse", object_external_id: "task-1" }),
    );

    await expect(assertTaskPayable({ id: "task-1", invoiceId: "inv-1" })).rejects.toThrow(
      /invoice is not bound to this task/,
    );
  });

  it("rejects when paid but not bound to any object", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: "paid" }));

    await expect(assertTaskPayable({ id: "task-1", invoiceId: "inv-1" })).rejects.toThrow(
      /invoice is not bound to this task/,
    );
  });

  it("uses BILLING_URL when set", async () => {
    process.env.BILLING_URL = "http://localhost:9000/";
    fetchMock.mockResolvedValue(jsonResponse({ status: "paid" }));

    await assertTaskPayable({ invoiceId: "inv-9" });

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:9000/api/invoices/inv-9/status");
  });

  it("rejects when the invoice is not paid", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: "issued" }));

    await expect(assertTaskPayable({ invoiceId: "inv-1" })).rejects.toThrow(/billing gate/);
  });

  it("rejects fail-closed when billing returns an error status", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "boom" }, false, 500));

    await expect(assertTaskPayable({ invoiceId: "inv-1" })).rejects.toThrow(/billing gate/);
  });

  it("rejects fail-closed when fetch fails", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    await expect(assertTaskPayable({ invoiceId: "inv-1" })).rejects.toThrow(/billing gate/);
  });

  it("rejects when BILLING_SERVICE_TOKEN is not set, without calling billing", async () => {
    delete process.env.BILLING_SERVICE_TOKEN;

    await expect(assertTaskPayable({ invoiceId: "inv-1" })).rejects.toThrow(/billing gate/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
