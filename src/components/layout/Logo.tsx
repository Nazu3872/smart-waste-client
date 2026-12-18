import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-mark.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("h-9 w-9 shrink-0 select-none", className)}
    />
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
  const inner = compact ? (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8" />
      <span className="sr-only">SmartWaste</span>
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "light" ? "/logo-light.png" : "/logo.png"}
      alt="SmartWaste"
      draggable={false}
      className={cn("h-8 w-auto select-none sm:h-9", className)}
    />
  );

  if (!href) return inner;
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F6B46]"
      aria-label="SmartWaste home"
    >
      {inner}
    </Link>
  );
}
