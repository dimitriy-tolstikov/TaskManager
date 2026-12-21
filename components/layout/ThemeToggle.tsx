"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { updateUserTheme } from "@/lib/apiClient";
import {
  applyThemeToDocument,
  resolveStoredTheme,
  resolveStoredThemeFromDocument,
  type ThemeMode,
} from "@/lib/theme";

type Theme = ThemeMode;

const THEME_EVENT = "theme-change";

// External store over localStorage: SSR always matches the server snapshot (dark),
// so no hydration mismatch when a light theme is persisted.
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getSnapshot(): Theme {
  return resolveStoredThemeFromDocument();
}

function getServerSnapshot(): Theme {
  return "dark";
}

interface ThemeToggleProps {
  initialTheme?: string;
}

export function ThemeToggle({ initialTheme }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (initialTheme) {
      const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
      const resolved = resolveStoredTheme(initialTheme, prefersLight);
      localStorage.setItem("theme", resolved);
      window.dispatchEvent(new Event(THEME_EVENT));
    }
  }, [initialTheme]);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    window.dispatchEvent(new Event(THEME_EVENT));
    void updateUserTheme(next).catch(() => undefined);
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
