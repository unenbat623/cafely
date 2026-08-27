"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { telHref } from "@/lib/utils";

export default function FloatingCall({ phone, label }: { phone: string; label: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!phone) return null;

  return (
    <AnimatePresence>
      {show ? (
        <motion.a
          href={telHref(phone)}
          initial={{ opacity: 0, scale: 0.7, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.7, y: 20 }}
          className="btn btn-primary pulse-ring fixed bottom-5 right-5 z-50 !rounded-full !p-4 shadow-xl sm:!px-6 sm:!py-4 no-print"
          aria-label={label}
        >
          <Phone size={22} />
          <span className="hidden sm:inline">{label}</span>
        </motion.a>
      ) : null}
    </AnimatePresence>
  );
}
