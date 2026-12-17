"use client";

import { useEffect } from "react";

import type { TaskView } from "@/components/tasks/ViewTabs";

const VIEW_BY_DIGIT: TaskView[] = ["list", "kanban", "today", "calendar", "goals", "time"];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

interface KeyboardShortcutsOptions {
  onFocusQuickAdd: () => void;
  onFocusSearch: () => void;
  onViewChange: (view: TaskView) => void;
  onShowHelp: () => void;
}

export function useKeyboardShortcuts({
  onFocusQuickAdd,
  onFocusSearch,
  onViewChange,
  onShowHelp,
}: KeyboardShortcutsOptions) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        onShowHelp();
        return;
      }
      if (isTypingTarget(event.target)) {
        return;
      }
      if (event.key === "n") {
        event.preventDefault();
        onFocusQuickAdd();
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        onFocusSearch();
        return;
      }
      const digit = Number(event.key);
      if (digit >= 1 && digit <= VIEW_BY_DIGIT.length) {
        event.preventDefault();
        onViewChange(VIEW_BY_DIGIT[digit - 1]);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onFocusQuickAdd, onFocusSearch, onViewChange, onShowHelp]);
}

export const KEYBOARD_SHORTCUTS_HELP = [
  { keys: "n", description: "Быстрое добавление задачи" },
  { keys: "/", description: "Поиск задач" },
  { keys: "1–6", description: "Переключение вкладок видов" },
  { keys: "?", description: "Показать сочетания клавиш" },
] as const;
