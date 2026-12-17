import { ZodError } from "zod";

import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from "@/lib/errors";

export interface McpErrorResult {
  content: [{ type: "text"; text: string }];
  isError: true;
}

export function mapDomainError(error: unknown): McpErrorResult {
  if (error instanceof ZodError) {
    return mcpError(error.issues[0]?.message ?? "Некорректные данные");
  }
  if (error instanceof ValidationError || error instanceof UnauthorizedError) {
    return mcpError(error.message);
  }
  if (error instanceof ConflictError) {
    return mcpError(error.message);
  }
  if (error instanceof NotFoundError) {
    return mcpError(error.message);
  }
  console.error(error);
  return mcpError("Что-то пошло не так");
}

function mcpError(message: string): McpErrorResult {
  return {
    content: [{ type: "text", text: JSON.stringify({ error: message }) }],
    isError: true,
  };
}
