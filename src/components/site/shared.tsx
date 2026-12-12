"use client";

import { motion } from "motion/react";
import { FacebookIcon, InstagramIcon, YoutubeIcon, TiktokIcon, MessengerIcon } from "./BrandIcons";
import type { SiteSettings } from "@/lib/types";

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  sub,
  center = true,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "text-center max-w-2xl mx-auto" : "max-w-2xl"}>
      {eyebrow ? (
        <span
          className={`mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-brand ${
            center ? "justify-center" : ""
          }`}
        >
          <span className="h-px w-6 bg-[linear-gradient(90deg,transparent,var(--brand))]" />
          {eyebrow}
          <span className="h-px w-6 bg-[linear-gradient(90deg,var(--brand),transparent)]" />
        </span>
      ) : null}
      <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-4xl md:text-5xl">{title}</h2>
      {sub ? <p className="muted-text mt-4 text-base leading-relaxed sm:text-lg">{sub}</p> : null}
      <div
        className={`mt-6 h-px w-24 bg-[linear-gradient(90deg,transparent,var(--brand),transparent)] ${center ? "mx-auto" : ""}`}
      />
    </div>
  );
}

const SOCIALS = [
  { key: "facebook", Icon: FacebookIcon, label: "Facebook" },
  { key: "instagram", Icon: InstagramIcon, label: "Instagram" },
  { key: "tiktok", Icon: TiktokIcon, label: "TikTok" },
  { key: "youtube", Icon: YoutubeIcon, label: "YouTube" },
  { key: "messenger", Icon: MessengerIcon, label: "Messenger" },
] as const;

export function SocialLinks({ social, size = 20 }: { social: SiteSettings["social"]; size?: number }) {
  const links = SOCIALS.filter((s) => /^https?:\/\//i.test(social[s.key]));
  if (!links.length) return null;
  return (
    <div className="flex items-center gap-2.5">
      {links.map(({ key, Icon, label }) => (
        <a
          key={key}
          href={social[key]}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={label}
          title={label}
          className="tap grid place-items-center rounded-full border border-line bg-[color-mix(in_oklab,var(--text)_7%,transparent)] p-2.5 transition duration-[var(--dur)] [transition-timing-function:var(--ease-out-quint)] hover:-translate-y-0.5 hover:border-brand hover:bg-brand hover:text-brand-fg hover:elev-2"
        >
          <Icon size={size} />
        </a>
      ))}
    </div>
  );
}

export function Pill({ children, active, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={`shrink-0 rounded-pill border px-4 py-2 text-sm font-medium transition duration-[var(--dur)] [transition-timing-function:var(--ease-out-quint)] active:scale-95 ${
        active
          ? "border-brand bg-[linear-gradient(120deg,var(--brand),color-mix(in_oklab,var(--accent)_65%,var(--brand)))] text-brand-fg elev-2"
          : "border-line bg-[color-mix(in_oklab,var(--text)_6%,transparent)] hover:border-brand/60 hover:text-brand"
      }`}
    >
      {children}
    </button>
  );
}
