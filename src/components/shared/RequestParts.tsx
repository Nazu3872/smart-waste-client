import { Clock3, Recycle } from "lucide-react";
import { PaymentRecordBadge, RecyclingBadge, RequestStatusBadge } from "@/components/ui/Badges";
import type { PaymentRecord, RecyclingInfo, RequestItem, StatusHistoryEntry } from "@/lib/types";
import {
  cn,
  formatDateTime,
  formatNumber,
  formatTaka,
  formatWeight,
  personOf,
  recyclingStatusLabel,
  refName,
  requestStatusLabel,
} from "@/lib/utils";

/** Item-by-item breakdown for a collection request (estimated & actual weights, saved unit price). */
export function ItemsTable({
  items,
  showActual = true,
  emptyLabel = "No items in this request.",
}: {
  items: RequestItem[] | undefined;
  showActual?: boolean;
  emptyLabel?: string;
}) {
  const list = items || [];
  if (list.length === 0) return <p className="py-6 text-center text-sm text-muted">{emptyLabel}</p>;

  const hasActual = showActual && list.some((it) => typeof it.actualWeight === "number");
  const estimatedTotal = list.reduce((sum, it) => sum + Number(it.estimatedWeight || 0) * Number(it.unitPrice || 0), 0);
  const actualTotal = list.reduce(
    (sum, it) => sum + Number(it.actualWeight ?? it.estimatedWeight ?? 0) * Number(it.unitPrice || 0),
    0
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wider text-muted">
            <th className="py-2.5 pr-3 font-semibold">Category</th>
            <th className="px-3 py-2.5 text-right font-semibold">Est. weight</th>
            {hasActual ? <th className="px-3 py-2.5 text-right font-semibold">Actual weight</th> : null}
            <th className="px-3 py-2.5 text-right font-semibold">Price / kg (saved)</th>
            <th className="py-2.5 pl-3 text-right font-semibold">{hasActual ? "Final amount" : "Estimated amount"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {list.map((it) => {
            const weight = it.actualWeight ?? it.estimatedWeight;
            const line = Number(weight || 0) * Number(it.unitPrice || 0);
            return (
              <tr key={it._id} className="align-top">
                <td className="py-3 pr-3">
                  <div className="flex items-start gap-3">
                    {it.image ? (
                      <span className="mt-0.5 block h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#EEF3E4] ring-1 ring-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={it.image} alt="" className="h-full w-full object-cover" />
                      </span>
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{it.categoryName}</p>
                      {it.description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{it.description}</p> : null}
                      {it.wasteImage ? (
                        <a
                          href={it.wasteImage}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-2 rounded-xl border border-line bg-cream/60 px-2 py-1.5 text-[11px] font-medium text-[#0F6B46] hover:bg-cream"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.wasteImage} alt="Waste photo" className="h-9 w-9 rounded-lg object-cover" />
                          View waste photo
                        </a>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted">{formatWeight(it.estimatedWeight)}</td>
                {hasActual ? (
                  <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-ink">
                    {typeof it.actualWeight === "number" ? formatWeight(it.actualWeight) : "—"}
                  </td>
                ) : null}
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted">{formatTaka(it.unitPrice)}</td>
                <td className="whitespace-nowrap py-3 pl-3 text-right font-semibold tabular-nums text-ink">{formatTaka(line)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-line text-sm">
            <td className="py-3 pr-3 font-medium text-muted" colSpan={hasActual ? 4 : 3}>
              {hasActual ? "Total from actual weights" : "Estimated total"}
            </td>
            <td className="py-3 pl-3 text-right font-display text-base font-bold tabular-nums text-ink">
              {formatTaka(hasActual ? actualTotal : estimatedTotal)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Recycling breakdown per item — recyclable + non-recyclable weights, center and status. */
export function RecyclingItemsTable({ items }: { items: RequestItem[] | undefined }) {
  const list = items || [];
  if (list.length === 0) return <p className="py-6 text-center text-sm text-muted">No items in this request.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[700px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wider text-muted">
            <th className="py-2.5 pr-3 font-semibold">Category</th>
            <th className="px-3 py-2.5 text-right font-semibold">Actual</th>
            <th className="px-3 py-2.5 text-right font-semibold">Recyclable</th>
            <th className="px-3 py-2.5 text-right font-semibold">Non-recyclable</th>
            <th className="px-3 py-2.5 font-semibold">Recycling center</th>
            <th className="py-2.5 pl-3 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {list.map((it) => {
            const rec: RecyclingInfo | undefined = it.recycling;
            const center = typeof rec?.recyclingCenter === "object" && rec?.recyclingCenter ? rec.recyclingCenter.name : rec?.recyclingCenterName || "—";
            return (
              <tr key={it._id} className="align-top">
                <td className="py-3 pr-3">
                  <p className="font-semibold text-ink">{it.categoryName}</p>
                  {rec?.notes ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{rec.notes}</p> : null}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-ink">{formatWeight(it.actualWeight)}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-[#0F6B46]">
                  {typeof rec?.recyclableWeight === "number" ? formatWeight(rec.recyclableWeight) : "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted">
                  {typeof rec?.nonRecyclableWeight === "number" ? formatWeight(rec.nonRecyclableWeight) : "—"}
                </td>
                <td className="px-3 py-3 text-ink">{center}</td>
                <td className="whitespace-nowrap py-3 pl-3">
                  <RecyclingBadge status={rec?.status || "PENDING"} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Status history timeline (oldest → newest, latest highlighted). */
export function StatusTimeline({ history }: { history: StatusHistoryEntry[] | undefined }) {
  const list = (history || []).slice().sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  if (list.length === 0) {
    return <p className="py-4 text-sm text-muted">No status history has been recorded yet.</p>;
  }
  return (
    <ol className="relative space-y-0">
      {list.map((entry, idx) => {
        const isLast = idx === list.length - 1;
        const actor = personOf(entry.by);
        return (
          <li key={`${entry.status}-${entry.at}-${idx}`} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!isLast ? <span className="absolute left-[11px] top-6 h-[calc(100%-14px)] w-px bg-line" aria-hidden="true" /> : null}
            <span
              className={cn(
                "relative z-10 mt-0.5 grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full ring-4 ring-white",
                isLast ? "bg-[#0F6B46] text-white" : "bg-sand text-muted"
              )}
            >
              <Clock3 className="h-3 w-3" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <RequestStatusBadge status={entry.status} />
                <span className="text-[11px] text-muted">{formatDateTime(entry.at)}</span>
                {actor?.name ? <span className="text-[11px] text-muted">· by {actor.name}</span> : null}
              </div>
              {entry.note ? <p className="mt-1.5 text-sm leading-relaxed text-[#3b4a43]">{entry.note}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Payment attempts table used on customer request detail and admin request detail. */
export function PaymentsMiniTable({ payments, compact = false }: { payments: PaymentRecord[] | undefined; compact?: boolean }) {
  const list = payments || [];
  if (list.length === 0) {
    return <p className="py-4 text-sm text-muted">No payment attempts recorded for this request yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-left text-sm", compact ? "min-w-[520px]" : "min-w-[640px]")}>
        <thead>
          <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wider text-muted">
            <th className="py-2.5 pr-3 font-semibold">Transaction</th>
            <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
            <th className="px-3 py-2.5 font-semibold">Method</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="py-2.5 pl-3 text-right font-semibold">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {list.map((p) => (
            <tr key={p._id}>
              <td className="py-2.5 pr-3">
                <p className="font-mono text-xs font-semibold text-ink">{p.transactionId}</p>
                {p.failureReason ? <p className="mt-0.5 text-[11px] text-red-600">{p.failureReason}</p> : null}
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-ink">{formatTaka(p.amount)}</td>
              <td className="px-3 py-2.5 text-muted">{p.method || "—"}</td>
              <td className="px-3 py-2.5">
                <PaymentRecordBadge status={p.status} />
              </td>
              <td className="whitespace-nowrap py-2.5 pl-3 text-right text-xs text-muted">
                {formatDateTime(p.paidAt || p.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Compact item chips like "Plastic Waste 3 kg +1 more". */
export function ItemSummary({ items }: { items: RequestItem[] | undefined }) {
  const list = items || [];
  if (list.length === 0) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="font-medium text-ink">{list[0].categoryName}</span>
      <span className="text-muted">{formatNumber(list[0].actualWeight ?? list[0].estimatedWeight, 1)} kg</span>
      {list.length > 1 ? (
        <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium text-muted ring-1 ring-line">
          +{list.length - 1} more
        </span>
      ) : null}
    </span>
  );
}

export function recyclingSummaryLabel(rec: RecyclingInfo | undefined): string {
  if (!rec) return "Pending";
  return recyclingStatusLabel(rec.status);
}

export function centerNameOf(rec: RecyclingInfo | undefined): string {
  if (!rec) return "—";
  return refName(rec.recyclingCenter, rec.recyclingCenterName || "—");
}

export function requestStatusText(status: string): string {
  return requestStatusLabel(status);
}
