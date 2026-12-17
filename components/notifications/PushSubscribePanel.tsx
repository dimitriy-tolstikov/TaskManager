"use client";

import { useState } from "react";

import { DigestSettingsForm } from "@/components/notifications/DigestSettingsForm";
import { Button } from "@/components/ui/button";
import { getPushPublicKey, subscribePush } from "@/lib/apiClient";

type PushUiState = "unsupported" | "idle" | "subscribed" | "denied" | "working" | "error";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const base64Safe = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64Safe);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

function initialPushUiState(): PushUiState {
  if (typeof window === "undefined") {
    return "idle";
  }
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  return "idle";
}

export function PushSubscribePanel() {
  const [state, setState] = useState<PushUiState>(initialPushUiState);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubscribe() {
    setState("working");
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const { publicKey } = await getPushPublicKey();
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
        throw new Error("Не удалось получить ключи подписки");
      }
      await subscribePush({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      });
      setState("subscribed");
    } catch (cause) {
      setState("error");
      setMessage(cause instanceof Error ? cause.message : "Что-то пошло не так");
    }
  }

  if (state === "unsupported") {
    return (
      <p className="text-xs text-muted-foreground">Браузер не поддерживает push-уведомления.</p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border pt-2">
      <p className="text-sm font-medium">Уведомления</p>
      {state === "subscribed" ? (
        <p className="text-xs text-muted-foreground">Push включён на этом устройстве.</p>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          disabled={state === "working" || state === "denied"}
          onClick={() => void handleSubscribe()}
        >
          {state === "denied" ? "Доступ запрещён" : "Включить push"}
        </Button>
      )}
      {message && <p className="text-xs text-destructive">{message}</p>}
      <DigestSettingsForm />
    </div>
  );
}
