import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-lg", className)} aria-hidden="true" />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
      aria-hidden="true"
    />
  );
}

export function FullPageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream px-6 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-forest text-lime-brand">
        <span className="inline-block h-6 w-6 animate-spin rounded-full border-[3px] border-lime-brand border-t-transparent" />
      </div>
      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  );
}
