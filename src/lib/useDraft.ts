"use client";

import { useEffect, useCallback, useMemo, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Формын түр төлөв — mutate маягаар засаад immutable-аар хадгална */
export function useDraft<T>(initial: T) {
  // Keep inputs disabled while the server-rendered form has no change handlers.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [draft, setDraft] = useState<T>(() => structuredClone(initial));
  const [saved, setSaved] = useState<T>(() => structuredClone(initial));

  const update = useCallback((fn: (d: T) => void) => {
    setDraft((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  const commit = useCallback((value?: T) => {
    setSaved(structuredClone(value ?? draft));
  }, [draft]);

  const reset = useCallback(() => setDraft(structuredClone(saved)), [saved]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return { ready, draft, setDraft, update, dirty, commit, reset };
}
