"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "./i18n";

/**
 * Хэлний сонголтыг localStorage-д хадгална.
 * useSyncExternalStore ашигласнаар server render "mn"-ээр эхлээд,
 * hydration дууссаны дараа хэрэглэгчийн сонголт руу шилжинэ.
 */

const KEY = "cafe-lang";
let cached: Lang | null = null;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): Lang {
  if (cached === null) {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(KEY);
    } catch {
      stored = null;
    }
    cached = stored === "en" || stored === "mn" ? stored : "mn";
  }
  return cached;
}

const getServerSnapshot = (): Lang => "mn";

export function setLang(next: Lang) {
  cached = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* private mode */
  }
  document.documentElement.lang = next;
  listeners.forEach((fn) => fn());
}

export function useLang(): [Lang, (l: Lang) => void] {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return [lang, setLang];
}

/** Клиент дээрх одоогийн origin (SSR үед хоосон) */
export function useOrigin(): string {
  return useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
}
