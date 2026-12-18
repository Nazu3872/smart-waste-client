import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#0F6B46" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="#159462" strokeWidth="1.5" opacity="0.7" />
      <path d="M15.5 18.5h17l-1.6 16.2a2.4 2.4 0 0 1-2.4 2.1h-9a2.4 2.4 0 0 1-2.4-2.1L15.5 18.5Z" fill="#F8F7F1" />
      <path d="M13 15.8h22" stroke="#F8F7F1" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M19.5 15.8v-1.6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v1.6"
        stroke="#F8F7F1"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M25.8 29.6c4.3-1 6.8-3.6 7.8-7.8-4.3 1-6.8 3.6-7.8 7.8Z" fill="#C9F26B" />
      <path d="M25.8 29.6c-2.3-2.6-1.8-5.4.1-8" stroke="#0F6B46" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M20.5 25.5v6.5M27 25.5v6.5" stroke="#0F6B46" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="0.1 4.6" />
    </svg>
  );
}

export function Logo({
  variant = "dark",
  href = "/",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  href?: string | null;
  compact?: boolean;
  className?: string;
}) {
  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={compact ? "h-8 w-8" : "h-9 w-9"} />
      {!compact ? (
        <span className={cn("font-display text-[1.3rem] font-bold leading-none tracking-tight", variant === "light" ? "text-white" : "text-ink")}>
          Smart<span className="text-[#0F6B46] [.text-white_&]:text-[#C9F26B]">Waste</span>
        </span>
      ) : (
        <span className="sr-only">SmartWaste</span>
      )}
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F6B46]" aria-label="SmartWaste home">
      {inner}
    </Link>
  );
}
