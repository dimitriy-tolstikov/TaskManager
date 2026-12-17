"use client";

import { useCallback, useEffect, useState } from "react";

import { getWorkloadDashboard, type WorkloadDashboardDto } from "@/lib/client/workload";

const EMPTY: WorkloadDashboardDto = {
  hoursByArea: [],
  overdueTaskCount: 0,
  activeGoals: [],
};

export function useWorkloadDashboard() {
  const [data, setData] = useState<WorkloadDashboardDto>(EMPTY);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setData(await getWorkloadDashboard());
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getWorkloadDashboard()
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, isLoading, refresh };
}
