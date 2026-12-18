import type { LucideIcon } from "lucide-react";
import { Skeleton } from "./Skeleton";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  lime: "bg-[#C9F26B]/45 text-[#0C2B22]",
  forest: "bg-[#0C2B22] text-[#C9F26B]",
  amber: "bg-amber-50 text-amber-700",
  sky: "bg-sky-50 text-sky-700",
  rose: "bg-rose-50 text-rose-700",
  sand: "bg-sand text-[#3b4a43]",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
  loading = false,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  loading?: boolean;
  className?: string;
}) {
  if (loading) {
    return (
      <div className="surface-card flex min-h-[124px] flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-10 rounded-xl" />
        </div>
        <div>
          <Skeleton className="h-7 w-28" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("surface-card group flex min-h-[124px] flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-md", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium leading-snug text-muted">{label}</p>
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", TONES[tone])}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <div className="mt-4">
        <p className="font-display text-[1.55rem] font-bold leading-none text-ink">{value}</p>
        {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
      </div>
    </div>
  );
}
