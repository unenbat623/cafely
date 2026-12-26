"use client";

import { useSyncExternalStore } from "react";
import { openState } from "./hours";
import type { Hours } from "./types";

function subscribe(refresh: () => void) {
  const timer = setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}
const minute = () => Math.floor(Date.now()/60000);
export function useMinute() {
  return new Date(useSyncExternalStore(subscribe, minute, minute)*60000);
}
export function useHours(hours: Hours) {
  return openState(hours, useMinute());
}
