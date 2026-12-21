"use client";

import { useEffect, useState } from "react";

import { useDateTimePreferences } from "@/components/providers/DateTimePreferencesProvider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getUserProfile, updateUserDateTimePreferences } from "@/lib/apiClient";
import type { TimeFormat, WeekStartsOn } from "@/lib/dateTimePreferences";
import { t } from "@/lib/i18n";

export function DateTimePreferencesForm() {
  const { preferences, setPreferences } = useDateTimePreferences();
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartsOn>(preferences.weekStartsOn);
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(preferences.timeFormat);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      void getUserProfile()
        .then((profile) => {
          setWeekStartsOn(profile.weekStartsOn);
          setTimeFormat(profile.timeFormat);
        })
        .catch(() => {
          setMessage(t("settings.datetime.loadError"));
        });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const profile = await updateUserDateTimePreferences({ weekStartsOn, timeFormat });
      setWeekStartsOn(profile.weekStartsOn);
      setTimeFormat(profile.timeFormat);
      setPreferences({ weekStartsOn: profile.weekStartsOn, timeFormat: profile.timeFormat });
      setMessage(t("settings.datetime.saved"));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : t("settings.datetime.error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSave(event)}
      className="space-y-3 rounded-lg border border-border p-4"
    >
      <DateTimeSettingsHeader />
      <div className="space-y-1.5">
        <Label htmlFor="week-starts-on">{t("settings.datetime.weekStart")}</Label>
        <select
          id="week-starts-on"
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={weekStartsOn}
          onChange={(event) => setWeekStartsOn(Number(event.target.value) === 0 ? 0 : 1)}
        >
          <option value={1}>{t("settings.datetime.monday")}</option>
          <option value={0}>{t("settings.datetime.sunday")}</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="time-format">{t("settings.datetime.timeFormat")}</Label>
        <select
          id="time-format"
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={timeFormat}
          onChange={(event) => setTimeFormat(event.target.value === "12" ? "12" : "24")}
        >
          <option value="24">{t("settings.datetime.format24")}</option>
          <option value="12">{t("settings.datetime.format12")}</option>
        </select>
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={saving}>
        {t("settings.datetime.save")}
      </Button>
      {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
    </form>
  );
}

function DateTimeSettingsHeader() {
  return (
    <div>
      <h2 className="text-sm font-semibold">{t("settings.datetime.title")}</h2>
      <p className="text-xs text-muted-foreground">{t("settings.datetime.description")}</p>
    </div>
  );
}
