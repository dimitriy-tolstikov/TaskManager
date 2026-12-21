export type ThemeMode = "light" | "dark";

/** Resolve persisted theme preference (light / dark / system). */
export function resolveStoredTheme(stored: string | null, prefersLight: boolean): ThemeMode {
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  if (stored === "system" && prefersLight) {
    return "light";
  }
  return "dark";
}

export function resolveStoredThemeFromDocument(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  return resolveStoredTheme(localStorage.getItem("theme"), prefersLight);
}

export function applyThemeToDocument(theme: ThemeMode) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}
