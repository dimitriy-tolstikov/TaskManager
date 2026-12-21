"use client";

import { ArrowLeft } from "lucide-react";

import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { ApiKeysPanel } from "@/components/layout/ApiKeysPanel";
import { ExportMenu } from "@/components/layout/ExportMenu";
import { WebhooksPanel } from "@/components/layout/WebhooksPanel";
import { PushSubscribePanel } from "@/components/notifications/PushSubscribePanel";
import { DateTimePreferencesForm } from "@/components/settings/DateTimePreferencesForm";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

interface SettingsScreenProps {
  onBack: () => void;
}

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  return (
    <div className="flex min-h-screen min-w-0 flex-1 flex-col bg-background">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("settings.back")}
          onClick={onBack}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-lg font-semibold">{t("settings.title")}</h1>
      </header>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mx-auto flex max-w-lg flex-col gap-6">
          <DateTimePreferencesForm />
          <PushSubscribePanel />
          <WebhooksPanel />
          <ApiKeysPanel />
          <ExportMenu />
          <ChangePasswordDialog />
        </div>
      </div>
    </div>
  );
}
