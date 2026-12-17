import { describe, expect, it } from "vitest";
import { z } from "zod";

import { NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";

import { mapDomainError } from "../src/errors/mapDomainError.js";

describe("mapDomainError", () => {
  it("maps NotFoundError", () => {
    const result = mapDomainError(new NotFoundError("Задача не найдена"));
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Задача не найдена");
  });

  it("maps ZodError", () => {
    const schema = z.object({ title: z.string().min(1, "Введите название") });
    try {
      schema.parse({ title: "" });
    } catch (error) {
      const result = mapDomainError(error);
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain("Введите название");
    }
  });

  it("maps UnauthorizedError", () => {
    const result = mapDomainError(new UnauthorizedError("Требуется вход"));
    expect(result.content[0].text).toContain("Требуется вход");
  });

  it("maps ValidationError", () => {
    const result = mapDomainError(new ValidationError("Некорректные данные"));
    expect(result.content[0].text).toContain("Некорректные данные");
  });
});
