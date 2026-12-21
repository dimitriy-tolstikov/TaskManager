"use client";

import { forwardRef, useCallback, useRef, useState, type Ref } from "react";

import { Input } from "@/components/ui/input";

interface QuickAddProps {
  onAdd: (title: string) => Promise<void>;
}

function assignRef<T>(ref: Ref<T>, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

export const QuickAdd = forwardRef<HTMLInputElement, QuickAddProps>(function QuickAdd(
  { onAdd },
  ref,
) {
  const [title, setTitle] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  function refocusInput() {
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  async function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || !title.trim() || isAdding) {
      return;
    }
    event.preventDefault();
    setIsAdding(true);
    try {
      await onAdd(title.trim());
      setTitle("");
    } finally {
      setIsAdding(false);
      refocusInput();
    }
  }

  return (
    <Input
      ref={setInputRef}
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      onKeyDown={handleKeyDown}
      placeholder="Быстро добавить задачу… (Enter)"
      aria-label="Быстрое добавление задачи"
    />
  );
});
