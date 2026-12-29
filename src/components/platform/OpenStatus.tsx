"use client";

import { useHours } from "@/lib/useHours";
import type { Hours } from "@/lib/types";

export default function OpenStatus({hours}:{hours:Hours}) {
  const {open,label} = useHours(hours);
  return <p className={"flex items-center gap-2 text-sm font-medium "+(open ? "text-open" : "muted-text")}>
    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current"/>{label}</p>;
}
