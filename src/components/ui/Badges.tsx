import {
  paymentRecordStatusLabel,
  paymentStatusLabel,
  paymentTone,
  recyclingStatusLabel,
  recyclingTone,
  requestStatusLabel,
  requestTone,
  cn,
} from "@/lib/utils";

export function Pill({ tone, children, className }: { tone: string; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        tone,
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {children}
    </span>
  );
}

export function RequestStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Pill tone={requestTone(status)} className={className}>
      {requestStatusLabel(status)}
    </Pill>
  );
}

export function PaymentStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Pill tone={paymentTone(status)} className={className}>
      {paymentStatusLabel(status)}
    </Pill>
  );
}

export function PaymentRecordBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Pill tone={paymentTone(status)} className={className}>
      {paymentRecordStatusLabel(status)}
    </Pill>
  );
}

export function RecyclingBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Pill tone={recyclingTone(status)} className={className}>
      {recyclingStatusLabel(status)}
    </Pill>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Pill tone={active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-stone-100 text-stone-500 ring-stone-200"}>
      {active ? "Active" : "Inactive"}
    </Pill>
  );
}
