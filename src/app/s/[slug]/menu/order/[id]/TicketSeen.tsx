"use client";
import { useEffect } from "react";
import { rememberOrder } from "@/lib/lastOrder";

/** The guest reached the ticket, so the menu no longer needs to send them here. */
export default function TicketSeen({ slug, id }: { slug: string; id: string }) {
  useEffect(() => rememberOrder(slug, id, false), [slug, id]);
  return null;
}
