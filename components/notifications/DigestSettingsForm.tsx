"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getUserProfile, updateUserDigest } from "@/lib/apiClient";

export function DigestSettingsForm() {
  const [digestEnabled, setDigestEnabled] = useState(false);
  const [digestHour, setDigestHour] = useState(8);
  const [digestSaving, setDigestSaving] = useState(false);
  const [digestMessage, setDigestMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      void getUserProfile()
        .then((profile) => {
          setDigestEnabled(profile.digestEnabled);
          setDigestHour(profile.digestHour);
        })
        .catch(() => {
          setDigestMessage("Не удалось загрузить настройки");
        });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleDigestSave(event: React.FormEvent) {
    event.preventDefault();
    setDigestSaving(true);
    setDigestMessage(null);
    try {
      const profile = await updateUserDigest({
        digestEnabled,
        digestHour,
      });
      setDigestEnabled(profile.digestEnabled);
      setDigestHour(profile.digestHour);
      setDigestMessage("Сохранено");
    } catch (cause) {
      setDigestMessage(cause instanceof Error ? cause.message : "Что-то пошло не так");
    } finally {
      setDigestSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleDigestSave(event)} className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Утренний дайджест (Europe/Moscow) — задачи на сегодня и цели.
      </p>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <Checkbox
          checked={digestEnabled}
          onCheckedChange={(checked) => setDigestEnabled(checked === true)}
        />
        <span>Включить дайджест</span>
      </label>
      <div className="flex items-center gap-2">
        <Label htmlFor="digest-hour" className="text-xs text-muted-foreground">
          Час
        </Label>
        <Input
          id="digest-hour"
          type="number"
          min={0}
          max={23}
          className="h-8 w-16"
          value={digestHour}
          onChange={(event) => setDigestHour(Number(event.target.value))}
          disabled={!digestEnabled}
        />
      </div>
      <Button type="submit" variant="outline" size="sm" disabled={digestSaving}>
        Сохранить дайджест
      </Button>
      {digestMessage && <p className="text-xs text-muted-foreground">{digestMessage}</p>}
    </form>
  );
}
