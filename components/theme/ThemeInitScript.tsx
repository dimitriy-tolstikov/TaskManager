"use client";

import { themeInitScript } from "@/lib/theme-init-script";

/** SSR-only inline bootstrap; omitted on client re-renders (React 19 script warning). */
export function ThemeInitScript() {
  if (typeof window !== "undefined") {
    return null;
  }

  return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} suppressHydrationWarning />;
}
