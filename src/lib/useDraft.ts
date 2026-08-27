"use client";

import { useCallback, useMemo, useState } from "react";

/** Формын түр төлөв — mutate маягаар засаад immutable-аар хадгална */
export function useDraft<T>(initial: T) {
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

  return { draft, setDraft, update, dirty, commit, reset };
}
