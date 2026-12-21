"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ConfirmOptions = {
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const [open, setOpen] = useState(false);
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  const finish = useCallback((result: boolean) => {
    setOpen(false);
    const resolve = resolveRef.current;
    resolveRef.current = null;
    resolve?.(result);
    window.setTimeout(() => setPending(null), 150);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
      setPending(options);
      setOpen(true);
    });
  }, []);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      finish(false);
    }
  }

  const confirmLabel = pending?.confirmLabel ?? (pending?.destructive ? "Удалить" : "Подтвердить");
  const cancelLabel = pending?.cancelLabel ?? "Отмена";

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {pending && (
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogContent className="z-[100]" overlayClassName="z-[100]" showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>{pending.message}</DialogTitle>
              {pending.detail && <DialogDescription>{pending.detail}</DialogDescription>}
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => finish(false)}>
                {cancelLabel}
              </Button>
              <Button
                type="button"
                variant={pending.destructive ? "destructive" : "default"}
                onClick={() => finish(true)}
              >
                {confirmLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue["confirm"] {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmProvider");
  }
  return ctx.confirm;
}
