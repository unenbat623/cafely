"use client";
import { useEffect, useRef } from "react";
import { chime } from "@/lib/chime";

/** Show waiting orders in the tab title, and chime until someone accepts them. */
export default function NewOrderAlert({ waiting, latest }: { waiting: number; latest: number }) {
  const seen = useRef(latest);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = waiting ? `(${waiting}) ${base}` : base;
    if (latest > seen.current) {
      seen.current = latest;
      void chime();
      navigator.vibrate?.(200);
    }
    // Only strip our prefix: by cleanup time the next page may already have set its own title.
    return () => { document.title = document.title.replace(/^\(\d+\) /, ""); };
  }, [waiting, latest]);
  const pending = waiting > 0;
  useEffect(() => {
    if (!pending) return;
    const repeat = setInterval(() => void chime(), 30000);
    return () => clearInterval(repeat);
  }, [pending]);
  return null;
}
