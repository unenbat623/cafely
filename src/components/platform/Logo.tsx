import Link from "next/link";

export default function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-[linear-gradient(135deg,var(--brand),var(--accent))] shadow-[0_8px_24px_-10px_var(--brand)]">
        <span className="text-base leading-none">☕</span>
        <span className="absolute inset-0 bg-white/0 transition group-hover:bg-white/10" />
      </span>
      {!compact ? (
        <span className="font-display text-lg font-extrabold tracking-tight">
          Cafe<span className="gradient-text">ly</span>
        </span>
      ) : null}
    </Link>
  );
}
