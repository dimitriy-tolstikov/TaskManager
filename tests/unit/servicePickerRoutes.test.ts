import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as getBillingInvoices } from "@/app/api/integrations/billing-invoices/route";
import { GET as getTaskPicker } from "@/app/api/service/tasks/picker/route";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

vi.mock("@/lib/db", () => ({
  db: {
    task: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  getSession: vi.fn(),
}));

const taskFindMany = vi.mocked(db.task.findMany);
const taskCount = vi.mocked(db.task.count);
const getSessionMock = vi.mocked(getSession);
const fetchMock = vi.fn();

function as<T>(value: unknown): T {
  return value as T;
}

function pickerRequest(query = "", token?: string) {
  return new Request(`http://localhost/api/service/tasks/picker${query}`, {
    headers: token === undefined ? {} : { "X-Service-Token": token },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  process.env.BILLING_SERVICE_TOKEN = "secret-token";
  delete process.env.PORTAL_SERVICE_TOKEN;
  delete process.env.BILLING_URL;
  taskFindMany.mockResolvedValue(
    as([{ id: "task-1", title: "Foo task", status: "TODO", project: { name: "Сайт" } }]),
  );
  taskCount.mockResolvedValue(1);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.BILLING_SERVICE_TOKEN;
  delete process.env.PORTAL_SERVICE_TOKEN;
  delete process.env.BILLING_URL;
});

describe("GET /api/service/tasks/picker auth", () => {
  it("returns 401 without a service token", async () => {
    const response = await getTaskPicker(pickerRequest());

    expect(response.status).toBe(401);
    expect(taskFindMany).not.toHaveBeenCalled();
  });

  it("returns 401 with a wrong service token", async () => {
    const response = await getTaskPicker(pickerRequest("", "wrong"));

    expect(response.status).toBe(401);
    expect(taskFindMany).not.toHaveBeenCalled();
  });

  it("returns 503 fail-closed when no service token env is set", async () => {
    delete process.env.BILLING_SERVICE_TOKEN;

    const response = await getTaskPicker(pickerRequest("", "secret-token"));

    expect(response.status).toBe(503);
    expect(taskFindMany).not.toHaveBeenCalled();
  });

  it("accepts PORTAL_SERVICE_TOKEN as fallback", async () => {
    delete process.env.BILLING_SERVICE_TOKEN;
    process.env.PORTAL_SERVICE_TOKEN = "portal-token";

    const response = await getTaskPicker(pickerRequest("", "portal-token"));

    expect(response.status).toBe(200);
  });
});

describe("GET /api/service/tasks/picker query", () => {
  it("returns items with label/sublabel/status and total", async () => {
    const response = await getTaskPicker(pickerRequest("", "secret-token"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      items: [{ id: "task-1", label: "Foo task", sublabel: "Сайт", status: "TODO" }],
      total: 1,
    });
    expect(taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({ id: true, title: true, status: true }),
        take: 50,
        skip: 0,
      }),
    );
  });

  it("applies case-insensitive q, exact status, limit clamped to 200 and offset", async () => {
    const response = await getTaskPicker(
      pickerRequest("?q=Foo&status=TODO&limit=999&offset=5", "secret-token"),
    );

    expect(response.status).toBe(200);
    const where = { title: { contains: "Foo", mode: "insensitive" }, status: "TODO" };
    expect(taskFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, take: 200, skip: 5 }),
    );
    expect(taskCount).toHaveBeenCalledWith({ where });
  });

  it("falls back to null sublabel without a project name", async () => {
    taskFindMany.mockResolvedValue(
      as([{ id: "task-2", title: "Solo", status: "BACKLOG", project: null }]),
    );

    const response = await getTaskPicker(pickerRequest("", "secret-token"));
    const body = await response.json();

    expect(body.items[0].sublabel).toBeNull();
  });
});

describe("GET /api/integrations/billing-invoices", () => {
  const url = "http://localhost/api/integrations/billing-invoices?q=inv&status=issued";

  it("returns 401 without a session", async () => {
    getSessionMock.mockResolvedValue(null);

    const response = await getBillingInvoices(new Request(url));

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("proxies to billing with the service token server-side", async () => {
    getSessionMock.mockResolvedValue({ userId: "user-1", email: "a@b.c" });
    const payload = { items: [{ id: "inv-1", label: "Inv 1" }], total: 1 };
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => payload });

    const response = await getBillingInvoices(new Request(url));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://billing:8000/api/service/invoices/picker?q=inv&status=issued",
      expect.objectContaining({ headers: { "X-Service-Token": "secret-token" } }),
    );
  });

  it("degrades to an empty picker with 200 when upstream fails", async () => {
    getSessionMock.mockResolvedValue({ userId: "user-1", email: "a@b.c" });
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    const response = await getBillingInvoices(new Request(url));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ items: [], total: 0 });
  });

  it("degrades to an empty picker with 200 on upstream HTTP error", async () => {
    getSessionMock.mockResolvedValue({ userId: "user-1", email: "a@b.c" });
    fetchMock.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });

    const response = await getBillingInvoices(new Request(url));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [], total: 0 });
  });
});
