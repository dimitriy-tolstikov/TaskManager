"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_DATE_TIME_PREFERENCES,
  normalizeDateTimePreferences,
  type DateTimePreferences,
} from "@/lib/dateTimePreferences";

const PREFERENCES_EVENT = "datetime-preferences-change";

interface DateTimePreferencesContextValue {
  preferences: DateTimePreferences;
  setPreferences: (preferences: DateTimePreferences) => void;
}

const DateTimePreferencesContext = createContext<DateTimePreferencesContextValue | null>(null);

export function DateTimePreferencesProvider({
  initialPreferences,
  children,
}: {
  initialPreferences?: Partial<DateTimePreferences>;
  children: ReactNode;
}) {
  const [preferences, setPreferencesState] = useState<DateTimePreferences>(() =>
    normalizeDateTimePreferences({ ...DEFAULT_DATE_TIME_PREFERENCES, ...initialPreferences }),
  );

  const setPreferences = useCallback((next: DateTimePreferences) => {
    const normalized = normalizeDateTimePreferences(next);
    setPreferencesState(normalized);
    window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT, { detail: normalized }));
  }, []);

  useEffect(() => {
    function handleChange(event: Event) {
      const detail = (event as CustomEvent<DateTimePreferences>).detail;
      if (detail) {
        setPreferencesState(normalizeDateTimePreferences(detail));
      }
    }
    window.addEventListener(PREFERENCES_EVENT, handleChange);
    return () => window.removeEventListener(PREFERENCES_EVENT, handleChange);
  }, []);

  const value = useMemo(() => ({ preferences, setPreferences }), [preferences, setPreferences]);

  return (
    <DateTimePreferencesContext.Provider value={value}>
      {children}
    </DateTimePreferencesContext.Provider>
  );
}

export function useDateTimePreferences(): DateTimePreferencesContextValue {
  const context = useContext(DateTimePreferencesContext);
  if (!context) {
    return {
      preferences: DEFAULT_DATE_TIME_PREFERENCES,
      setPreferences: () => {},
    };
  }
  return context;
}
