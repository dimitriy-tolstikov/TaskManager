import { ru, type MessageTree } from "./ru";

function resolve(messages: MessageTree, path: string): string {
  const parts = path.split(".");
  let current: unknown = messages;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return path;
    }
  }
  return typeof current === "string" ? current : path;
}

/** Russian UI strings (NFR-4 foundation for future locales). */
export function t(key: string): string {
  return resolve(ru, key);
}
