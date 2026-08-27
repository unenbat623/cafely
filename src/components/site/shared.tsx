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
        <span className="inline-block text-xs font-semibold tracking-[0.22em] uppercase text-brand mb-3">{eyebrow}</span>
      ) : null}
      <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold leading-tight text-balance">{title}</h2>
      {sub ? <p className="muted-text mt-4 text-base sm:text-lg leading-relaxed">{sub}</p> : null}
      <div className={`mt-6 h-px w-24 bg-brand/70 ${center ? "mx-auto" : ""}`} />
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
  const links = SOCIALS.filter((s) => social[s.key]);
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
          className="grid place-items-center rounded-full border border-line bg-[color-mix(in_oklab,var(--text)_7%,transparent)] p-2.5 transition hover:bg-brand hover:text-brand-fg hover:border-brand hover:-translate-y-0.5"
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
      className={`shrink-0 rounded-pill border px-4 py-2 text-sm font-medium transition ${
        active
          ? "bg-brand text-brand-fg border-brand shadow-[0_8px_20px_-10px_var(--brand)]"
          : "border-line bg-[color-mix(in_oklab,var(--text)_6%,transparent)] hover:border-brand/60"
      }`}
    >
      {children}
    </button>
  );
}
