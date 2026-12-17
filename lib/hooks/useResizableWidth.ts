"use client";

import {
  useCallback,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function readStoredWidth(key: string, fallback: number, min: number, max: number): number {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return clamp(parsed, min, max);
}

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const SIDEBAR_WIDTH_EVENT = "sidebar-width-change";
const SIDEBAR_DEFAULT_WIDTH = 256;
const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_MAX_WIDTH = 480;

function subscribeSidebarWidth(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_WIDTH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_WIDTH_EVENT, callback);
  };
}

function getSidebarWidthSnapshot(): number {
  return readStoredWidth(
    SIDEBAR_WIDTH_KEY,
    SIDEBAR_DEFAULT_WIDTH,
    SIDEBAR_MIN_WIDTH,
    SIDEBAR_MAX_WIDTH,
  );
}

function getSidebarWidthServerSnapshot(): number {
  return SIDEBAR_DEFAULT_WIDTH;
}

function persistSidebarWidth(width: number) {
  localStorage.setItem(SIDEBAR_WIDTH_KEY, String(width));
  window.dispatchEvent(new Event(SIDEBAR_WIDTH_EVENT));
}

export function useSidebarWidth() {
  const storedWidth = useSyncExternalStore(
    subscribeSidebarWidth,
    getSidebarWidthSnapshot,
    getSidebarWidthServerSnapshot,
  );
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const width = dragWidth ?? storedWidth;

  const onResizePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      const startX = event.clientX;
      const startWidth = dragWidth ?? storedWidth;
      const handle = event.currentTarget;

      handle.setPointerCapture(event.pointerId);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      const onPointerMove = (ev: PointerEvent) => {
        const next = clamp(
          startWidth + (ev.clientX - startX),
          SIDEBAR_MIN_WIDTH,
          SIDEBAR_MAX_WIDTH,
        );
        setDragWidth(next);
      };

      const finish = () => {
        if (handle.hasPointerCapture(event.pointerId)) {
          handle.releasePointerCapture(event.pointerId);
        }
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        setDragWidth((current) => {
          if (current !== null) {
            persistSidebarWidth(current);
          }
          return null;
        });
        handle.removeEventListener("pointermove", onPointerMove);
        handle.removeEventListener("pointerup", finish);
        handle.removeEventListener("pointercancel", finish);
      };

      handle.addEventListener("pointermove", onPointerMove);
      handle.addEventListener("pointerup", finish);
      handle.addEventListener("pointercancel", finish);
    },
    [dragWidth, storedWidth],
  );

  return { width, onResizePointerDown };
}
