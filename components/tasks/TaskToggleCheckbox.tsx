"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import type { TaskStatus } from "@prisma/client";
import { AlertCircle, CheckIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { cn } from "@/lib/utils";

export const TASK_CHECK_CYCLE_MS = 480;
/** Minimum loading stroke cycles before finale (server may require more). */
export const TASK_CHECK_MIN_LOADING_CYCLES = 1;
/** Single cycle that eases into the native checkbox look. */
export const TASK_CHECK_FINALE_CYCLES = 1;
/** @deprecated Use {@link taskCheckAnimationTotalMs}. */
export const TASK_CHECK_ANIMATION_DURATION_MS = TASK_CHECK_CYCLE_MS;
export const TASK_CHECK_SETTLE_MS = 280;
export const TASK_TOGGLE_REQUEST_TIMEOUT_MS = 10_000;

export function taskCheckAnimationTotalMs(): number {
  return TASK_CHECK_CYCLE_MS * (TASK_CHECK_MIN_LOADING_CYCLES + TASK_CHECK_FINALE_CYCLES);
}

/** Loading + finale + settle crossfade before row chrome (e.g. strikethrough) should update. */
export function taskCheckToggleTotalMs(): number {
  return taskCheckAnimationTotalMs() + TASK_CHECK_SETTLE_MS;
}

type OverlayPhase = "loading" | "finale" | "settle";

/** Native checked state: synced with overlay so finale/settle crossfades stay coherent. */
export function resolveTaskCheckDisplayChecked(
  checked: boolean,
  pendingTarget: TaskStatus | undefined,
  overlayPhase: OverlayPhase | null | undefined,
): boolean {
  if (pendingTarget === undefined) {
    return checked;
  }
  if (pendingTarget === "DONE") {
    return overlayPhase === "settle";
  }
  return overlayPhase === "loading";
}

const CHECK_PATH = "M3.25 8.25 6.25 11.25 12.75 4.75";

/** Fixed box + stacking; indicator and stroke overlay share the same inset (regression-tested). */
export const TASK_CHECKBOX_STABLE_ROOT_CLASS =
  "relative box-border size-4 shrink-0 overflow-hidden rounded-[4px]";

export const TASK_CHECKBOX_LAYER_CLASS = "absolute inset-0 grid place-content-center text-current";

type OverlayKind = "draw" | "erase";

function AnimatedCheckStroke({
  kind,
  stage,
  onLoadingCycleEnd,
}: {
  kind: OverlayKind;
  stage: "loading" | "finale";
  onLoadingCycleEnd?: () => void;
}) {
  const isDraw = kind === "draw";
  const showGlow = stage === "finale";
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden>
      {showGlow && (
        <path
          d={CHECK_PATH}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          className={cn(
            "task-check-path-glow",
            isDraw ? "task-check-path-glow--finale-draw" : "task-check-path-glow--finale-erase",
          )}
        />
      )}
      <path
        d={CHECK_PATH}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        className={cn(
          "task-check-path",
          isDraw
            ? stage === "loading"
              ? "task-check-path--load-draw"
              : "task-check-path--finale-draw"
            : stage === "loading"
              ? "task-check-path--load-erase"
              : "task-check-path--finale-erase",
        )}
        onAnimationIteration={stage === "loading" ? () => onLoadingCycleEnd?.() : undefined}
      />
    </svg>
  );
}

interface TaskToggleCheckboxProps {
  checked: boolean;
  pendingTarget?: TaskStatus;
  /** API finished; loading loops until the current cycle ends, then finale plays. */
  serverSettled?: boolean;
  /** Request timed out; show error affordance instead of the checkbox. */
  failed?: boolean;
  failedAriaLabel: string;
  onToggleAnimationComplete?: () => void;
  onToggle: () => void;
  ariaLabel: string;
}

// eslint-disable-next-line max-lines-per-function -- stroke overlay state machine tied to pending toggle
export function TaskToggleCheckbox({
  checked,
  pendingTarget,
  serverSettled = false,
  failed = false,
  failedAriaLabel,
  onToggleAnimationComplete,
  onToggle,
  ariaLabel,
}: TaskToggleCheckboxProps) {
  const isPending = pendingTarget !== undefined;
  const [overlay, setOverlay] = useState<{
    kind: OverlayKind;
    phase: OverlayPhase;
  } | null>(null);
  const [settleOut, setSettleOut] = useState(false);
  const loadingCyclesRef = useRef(0);
  /** Bumped on each pending toggle so stroke animations always remount from 0%. */
  const [animationSession, setAnimationSession] = useState(0);
  const onToggleAnimationCompleteRef = useRef(onToggleAnimationComplete);

  useEffect(() => {
    onToggleAnimationCompleteRef.current = onToggleAnimationComplete;
  }, [onToggleAnimationComplete]);

  /* eslint-disable react-hooks/set-state-in-effect -- overlay + session reset when pendingTarget commits */
  useLayoutEffect(() => {
    if (pendingTarget === "DONE") {
      setAnimationSession((session) => session + 1);
      loadingCyclesRef.current = 0;
      setOverlay({ kind: "draw", phase: "loading" });
      setSettleOut(false);
      return;
    }
    if (pendingTarget === "TODO") {
      setAnimationSession((session) => session + 1);
      loadingCyclesRef.current = 0;
      setOverlay({ kind: "erase", phase: "loading" });
      setSettleOut(false);
      return;
    }
    setOverlay((prev) => (prev?.phase === "settle" ? prev : null));
    setSettleOut(false);
  }, [pendingTarget]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const tryAdvanceFromLoading = useCallback(() => {
    loadingCyclesRef.current += 1;
    if (!serverSettled || loadingCyclesRef.current < TASK_CHECK_MIN_LOADING_CYCLES) {
      return;
    }
    setOverlay((prev) => (prev?.phase === "loading" ? { ...prev, phase: "finale" } : prev));
  }, [serverSettled]);

  useEffect(() => {
    if (overlay?.phase !== "finale") {
      return;
    }
    const timer = window.setTimeout(() => {
      setOverlay((prev) => (prev?.phase === "finale" ? { ...prev, phase: "settle" } : prev));
    }, TASK_CHECK_CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [overlay?.phase]);

  useEffect(() => {
    if (overlay?.phase !== "settle") {
      return;
    }
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setSettleOut(true));
    });
    const timer = window.setTimeout(() => {
      setOverlay(null);
      setSettleOut(false);
      onToggleAnimationCompleteRef.current?.();
    }, TASK_CHECK_SETTLE_MS);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [overlay?.phase]);

  const overlayVisible = overlay !== null;
  const overlayPhase = overlay?.phase;
  const overlayKind = overlay?.kind;
  const overlaySettling = overlayPhase === "settle";
  const displayChecked = resolveTaskCheckDisplayChecked(checked, pendingTarget, overlayPhase);
  const hideNativeIndicator =
    overlayVisible &&
    overlayPhase !== "settle" &&
    (overlayKind === "draw" || overlayKind === "erase");
  const indicatorFadeIn = overlaySettling && pendingTarget === "DONE";
  const strokeStage: "loading" | "finale" = overlay?.phase === "loading" ? "loading" : "finale";
  const strokeRemountKey = overlay
    ? `${animationSession}-${overlay.kind}-${overlay.phase === "loading" ? "loading" : "finale"}`
    : "idle";

  const drawPendingFrame = overlayVisible && overlayKind === "draw" && overlayPhase !== "settle";
  const eraseLoading = overlayVisible && overlayKind === "erase" && overlayPhase === "loading";
  const drawFinaleFrame =
    overlayVisible &&
    overlayKind === "draw" &&
    (overlayPhase === "finale" || overlayPhase === "settle");
  const eraseFinaleFrame =
    overlayVisible &&
    overlayKind === "erase" &&
    (overlayPhase === "finale" || overlayPhase === "settle");

  if (failed) {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        aria-label={failedAriaLabel}
        data-testid="task-toggle-checkbox-error"
        className={cn(
          TASK_CHECKBOX_STABLE_ROOT_CLASS,
          "grid place-content-center border border-destructive/40 bg-destructive/10 text-destructive outline-none focus-visible:border-destructive focus-visible:ring-3 focus-visible:ring-destructive/30",
        )}
      >
        <AlertCircle className="size-3.5 shrink-0" aria-hidden />
      </button>
    );
  }

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={displayChecked}
      disabled={isPending}
      onCheckedChange={() => {
        if (!isPending) {
          onToggle();
        }
      }}
      aria-label={ariaLabel}
      aria-busy={isPending || overlaySettling || undefined}
      className={cn(
        "peer border border-input outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait disabled:opacity-100 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:bg-input/30 dark:data-checked:bg-primary",
        overlayVisible ? "transition-none" : "transition-colors",
        TASK_CHECKBOX_STABLE_ROOT_CLASS,
        drawPendingFrame && "bg-transparent text-primary dark:bg-input/30",
        drawFinaleFrame &&
          "task-check-root--finale-draw bg-transparent text-primary dark:bg-input/30",
        eraseLoading && "task-check-root--erase-loading",
        eraseFinaleFrame && "task-check-root--finale-erase",
        overlayPhase === "settle" && "task-check-root--settle",
      )}
      data-testid="task-toggle-checkbox"
      data-task-check-session={animationSession || undefined}
      style={{ "--task-check-cycle": `${TASK_CHECK_CYCLE_MS}ms` } as CSSProperties}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className={cn(
          TASK_CHECKBOX_LAYER_CLASS,
          "z-[1] transition-none [&>svg]:size-3.5",
          hideNativeIndicator && "opacity-0",
          indicatorFadeIn && "task-check-indicator-in",
        )}
      >
        <CheckIcon />
      </CheckboxPrimitive.Indicator>
      {overlayVisible && (
        <span
          className={cn(
            "pointer-events-none z-[2]",
            TASK_CHECKBOX_LAYER_CLASS,
            overlay.kind === "draw" && "text-primary",
            overlay.kind === "erase" && "text-primary-foreground",
            overlay.phase === "settle" && "task-check-stroke--settle",
            overlay.phase === "settle" && settleOut && "task-check-stroke--settle-out",
          )}
          aria-hidden
        >
          <AnimatedCheckStroke
            key={strokeRemountKey}
            kind={overlay.kind}
            stage={strokeStage}
            onLoadingCycleEnd={tryAdvanceFromLoading}
          />
        </span>
      )}
    </CheckboxPrimitive.Root>
  );
}
