"use client";

import { useCallback, useEffect, useState } from "react";

import { getActiveTimer, startTimer, stopTimer, type ActiveTimeEntryDto } from "@/lib/apiClient";

export function useActiveTimer() {
  const [active, setActive] = useState<ActiveTimeEntryDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setActive(await getActiveTimer());
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next = await getActiveTimer();
      if (!cancelled) {
        setActive(next);
      }
    };
    void load();
    const interval = setInterval(() => void load(), 30_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  async function start(taskId: string) {
    setError(null);
    try {
      setActive(await startTimer(taskId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Что-то пошло не так");
      throw cause;
    }
  }

  async function stop() {
    setError(null);
    await stopTimer();
    setActive(null);
  }

  return { active, error, refresh, start, stop };
}
