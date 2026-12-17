"use client";

import type { ReactNode } from "react";

import { useSidebarWidth } from "@/lib/hooks/useResizableWidth";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ResizableSidebarShellProps {
  children: ReactNode;
  className?: string;
}

export function ResizableSidebarShell({ children, className }: ResizableSidebarShellProps) {
  const { width, onResizePointerDown } = useSidebarWidth();

  return (
    <div className={cn("relative shrink-0", className)} style={{ width }}>
      {children}
      <button
        type="button"
        aria-label={t("sidebar.resizeHandle")}
        className="absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none border-0 bg-transparent p-0 after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:bg-border hover:after:bg-primary/60 active:after:bg-primary"
        onPointerDown={onResizePointerDown}
      />
    </div>
  );
}
