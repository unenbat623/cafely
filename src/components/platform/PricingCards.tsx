"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Minus } from "lucide-react";
import { PLANS } from "@/lib/plans";

export default function PricingCards({ compact = false, billing = false }: { compact?: boolean; billing?: boolean }) {
  return (
    <div className={`grid grid-cols-1 gap-5 ${compact ? "lg:grid-cols-3" : "lg:grid-cols-3"}`}>
      {PLANS.map((plan, i) => (
        <motion.div
          key={plan.id}
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: i * 0.08 }}
          className={`relative flex min-w-0 flex-col rounded-2xl border p-5 sm:p-7 transition duration-[var(--dur)] [transition-timing-function:var(--ease-out-quint)] hover:-translate-y-1 ${
            plan.highlight
              ? "glow-border border-brand/50 bg-[color-mix(in_oklab,var(--brand)_10%,var(--surface))] elev-3 ring-soft lg:-mt-4 lg:mb-[-1rem]"
              : "card hover:border-brand/40 hover:elev-2"
          }`}
        >
          {plan.highlight ? (
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-pill bg-[linear-gradient(100deg,var(--brand),var(--accent))] px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Бизнес
            </span>
          ) : null}

          <h3 className="font-display text-xl font-extrabold">{plan.name}</h3>
          <p className="mt-1.5 text-sm muted-text">{plan.tagline}</p>

          <div className="mt-6 flex flex-wrap items-end gap-2">
            <span className="font-display text-4xl font-extrabold tabular-nums tracking-tight">{plan.priceLabel}</span>
            <span className="pb-1.5 text-sm muted-text">/ {plan.period}</span>
          </div>

          <Link
            href="/register"
            className={`btn mt-6 w-full !py-3 ${plan.highlight ? "btn-gradient" : "btn-ghost"}`}
          >
            {plan.price === 0 ? "Үнэгүй эхлэх" : billing ? "Бүртгүүлээд авах" : "Удахгүй · Үнэгүй эхлэх"} <ArrowRight size={15} />
          </Link>

          <ul className="mt-7 space-y-3 text-sm">
            {plan.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full bg-brand/18 text-brand">
                  <Check size={11} strokeWidth={3} />
                </span>
                {f}
              </li>
            ))}
            {plan.missing?.map((f) => (
              <li key={f} className="flex items-start gap-2.5 muted-text line-through decoration-1">
                <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--text)_10%,transparent)]">
                  <Minus size={11} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>
  );
}
