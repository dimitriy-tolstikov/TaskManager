"use client";

import { useCallback, useRef, useState, type RefObject } from "react";

import type { TaskView } from "@/components/tasks/ViewTabs";
import { useKeyboardShortcuts } from "@/lib/hooks/useKeyboardShortcuts";

export function useTasksAppKeyboard(view: TaskView, setView: (view: TaskView) => void) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const quickAddRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const focusQuickAdd = useCallback(() => {
    if (view === "goals" || view === "time") {
      setView("list");
    }
    requestAnimationFrame(() => quickAddRef.current?.focus());
  }, [view, setView]);

  const focusSearch = useCallback(() => {
    if (view === "today" || view === "goals" || view === "time") {
      setView("list");
    }
    requestAnimationFrame(() => searchRef.current?.focus());
  }, [view, setView]);

  useKeyboardShortcuts({
    onFocusQuickAdd: focusQuickAdd,
    onFocusSearch: focusSearch,
    onViewChange: setView,
    onShowHelp: () => setShortcutsOpen(true),
  });

  function setSelectionEnabled(enabled: boolean) {
    setSelectionMode(enabled);
    if (!enabled) {
      setSelectedIds(new Set());
    }
  }

  return {
    shortcutsOpen,
    setShortcutsOpen,
    selectionMode,
    setSelectionEnabled,
    selectedIds,
    setSelectedIds,
    quickAddRef: quickAddRef as RefObject<HTMLInputElement | null>,
    searchRef: searchRef as RefObject<HTMLInputElement | null>,
  };
}
