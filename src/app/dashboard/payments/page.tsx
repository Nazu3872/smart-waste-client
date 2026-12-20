"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentRecordBadge, PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { api, apiEnvelope, getErrorMessage } from "@/lib/api";
import { PAYMENT_RECORD_STATUSES, PAYMENT_RECORD_STATUS_LABELS } from "@/lib/constants";
import { useDebouncedValue } from "@/lib/hooks";
import type { CollectionRequest, Pagination as PaginationMeta, PaymentRecord, RequestStatus } from "@/lib/types";
import { buildQuery, formatDateTime, formatTaka, refId } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount_high", label: "Amount: high to low" },
];

type PaymentWithRequest = PaymentRecord & {
  request?: string | { _id: string; requestNumber: string; status?: RequestStatus; pickup?: { city?: string }; estimatedFee?: number; finalFee?: number };
};

function requestIdOf(p: PaymentWithRequest): string {
  return refId(p.request);
}
function requestNumberOf(p: PaymentWithRequest): string {
  return p.requestNumber || (typeof p.request === "object" && p.request ? p.request.requestNumber : p.requestNumber) || "—";
}

export default function CustomerPaymentsPage() {
  const [items, setItems] = useState<PaymentWithRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const [detail, setDetail] = useState<PaymentWithRequest | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), status, sort });
      const res = await apiEnvelope<PaymentWithRequest[]>(`/api/payments${q}`);
      setItems(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, sort]);

  const openDetail = async (payment: PaymentWithRequest) => {
    setDetail(payment);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const fresh = await api<PaymentWithRequest>(`/api/payments/${payment._id}`);
      setDetail(fresh);
    } catch (err) {
      setDetailError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const hasFilters = Boolean(search.trim() || status);
  const paidCount = items.filter((p) => p.status === "PAID").length;

  const detailRequest = detail && typeof detail.request === "object" && detail.request ? detail.request : null;
  const detailRequestId = detail ? requestIdOf(detail) : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Every payment attempt and verified receipt for your pickups. Payments are confirmed only after server-side verification."
        actions={
          <Link href="/dashboard/requests" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
            <Receipt className="h-4 w-4" /> My requests
          </Link>
        }
      />

      <div className="surface-card flex items-center gap-3 p-4 text-xs text-muted">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <p className="leading-relaxed">
          You can only pay once your waste has been collected, weighed and the operator confirms the final fee. If a payment fails or is
          cancelled, you can safely retry from the request details page — duplicate successful payments are never accepted.
        </p>
      </div>

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search payments</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by request number or transaction ID…"
            className="input h-11 w-full rounded-full border-line bg-cream/50 pl-10 pr-10 text-sm outline-none focus:border-[#0F6B46]"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-white hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </label>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-44"
            aria-label="Filter by payment status"
          >
            <option value="">All statuses</option>
            {PAYMENT_RECORD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {PAYMENT_RECORD_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-48"
            aria-label="Sort payments"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="btn h-11 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50"
          >
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
          </button>
        </div>
      </div>

      {/* List */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load your payments" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No payments match your filters"
              description="Try a different transaction ID or clear the status filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatus("");
                  }}
                  className="btn btn-outline btn-sm rounded-full border-line"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={Wallet}
              title="No payments yet"
              description="Once a pickup is collected and the final fee is confirmed, you'll be able to pay online and your receipts will appear here."
              action={
                <Link href="/dashboard/requests" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                  View my requests <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Transaction</th>
                    <th className="px-4 py-3 font-semibold">Request</th>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((p) => {
                    const reqId = requestIdOf(p);
                    return (
                      <tr key={p._id} className="transition hover:bg-cream/40">
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-semibold text-ink">{p.transactionId}</p>
                          {p.failureReason ? <p className="mt-0.5 max-w-[220px] truncate text-[11px] text-red-600">{p.failureReason}</p> : null}
                        </td>
                        <td className="px-4 py-3.5">
                          {reqId ? (
                            <Link href={`/dashboard/requests/${reqId}`} className="font-mono text-xs font-semibold text-[#0F6B46] hover:underline">
                              {p.requestNumber}
                            </Link>
                          ) : (
                            <span className="font-mono text-xs font-semibold text-ink">{p.requestNumber}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted">{p.method || "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-ink">{formatTaka(p.amount)}</td>
                        <td className="px-4 py-3.5">
                          <PaymentRecordBadge status={p.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">{formatDateTime(p.paidAt || p.createdAt)}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void openDetail(p)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            Details <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
            <ul className="divide-y divide-line/70 md:hidden">
              {items.map((p) => (
                <li key={p._id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink">{p.transactionId}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {p.requestNumber} · {formatDateTime(p.paidAt || p.createdAt)}
                      </p>
                    </div>
                    <PaymentRecordBadge status={p.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-ink">{formatTaka(p.amount)}</span>
                    <button
                      type="button"
                      onClick={() => void openDetail(p)}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink"
                    >
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {pagination ? (
              <div>
                <p className="border-t border-line px-5 pt-3 text-[11px] text-muted">
                  {paidCount > 0 ? `${paidCount} verified payment${paidCount === 1 ? "" : "s"} on this page.` : "No verified payments on this page."}
                </p>
                <Pagination pagination={pagination} onPageChange={setPage} className="border-t-0 pt-0" />
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Detail modal */}
      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        title="Payment details"
        description={detail ? `Transaction ${detail.transactionId}` : undefined}
        size="md"
        footer={
          detail ? (
            <>
              <button type="button" onClick={() => setDetail(null)} className="btn btn-ghost rounded-full">
                Close
              </button>
              {detailRequestId ? (
                <Link href={`/dashboard/requests/${detailRequestId}`} className="btn btn-primary gap-2 rounded-full px-5 shadow-none" onClick={() => setDetail(null)}>
                  Open request <ExternalLink className="h-4 w-4" />
                </Link>
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-5">
            {detailError ? (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> Couldn&apos;t refresh details ({detailError}). Showing cached information.
              </div>
            ) : null}

            <div className="flex flex-col items-center rounded-2xl bg-cream/70 px-5 py-5 text-center ring-1 ring-line">
              <span
                className={`grid h-12 w-12 place-items-center rounded-full ${
                  detail.status === "PAID" ? "bg-emerald-100 text-emerald-700" : detail.status === "FAILED" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-700"
                }`}
              >
                {detail.status === "PAID" ? <CheckCircle2 className="h-6 w-6" /> : <CreditCard className="h-6 w-6" />}
              </span>
              <p className="mt-3 font-display text-3xl font-bold text-ink">{formatTaka(detail.amount)}</p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <PaymentRecordBadge status={detail.status} />
                <span className="text-[11px] text-muted">
                  {detail.currency || "BDT"} · {detail.gateway === "stripe" ? "Stripe" : "Online payment"}
                </span>
              </div>
              {detailLoading ? <p className="mt-2 text-[11px] text-muted">Refreshing latest status…</p> : null}
            </div>

            {detail.failureReason ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700">
                <span className="font-semibold">Reason:</span> {detail.failureReason}
              </div>
            ) : null}

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Transaction ID</dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">{detail.transactionId}</dd>
              </div>
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Request number</dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-ink">{requestNumberOf(detail)}</dd>
              </div>
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Payment method</dt>
                <dd className="mt-1 text-ink">{detail.method || "—"}</dd>
              </div>
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Gateway transaction</dt>
                <dd className="mt-1 break-all font-mono text-[11px] text-ink">{detail.gatewayTransactionId || "—"}</dd>
              </div>
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Initiated</dt>
                <dd className="mt-1 text-xs text-ink">{formatDateTime(detail.createdAt)}</dd>
              </div>
              <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Paid at</dt>
                <dd className="mt-1 text-xs text-ink">{detail.paidAt ? formatDateTime(detail.paidAt) : "—"}</dd>
              </div>
            </dl>

            {detailRequest ? (
              <div className="rounded-2xl border border-line bg-cream/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Linked request</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-ink">{detailRequest.requestNumber}</span>
                  {detailRequest.status ? <RequestStatusBadge status={detailRequest.status} /> : null}
                  {detailRequest.paymentStatus ? <PaymentStatusBadge status={detailRequest.paymentStatus} /> : null}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Final fee: <span className="font-semibold text-ink">{formatTaka(detailRequest.finalFee ?? detailRequest.estimatedFee ?? detail.amount)}</span>
                  {detailRequest.pickup?.city ? ` · ${detailRequest.pickup.city}` : ""}
                </p>
              </div>
            ) : null}

            {detail.status === "PENDING" ? (
              <p className="text-xs leading-relaxed text-muted">
                This payment is still pending confirmation from the gateway. Refresh the page or open the request to see the latest status.
              </p>
            ) : null}
            {detail.status === "FAILED" || detail.status === "CANCELLED" ? (
              <p className="text-xs leading-relaxed text-muted">
                This attempt was not completed{detail.status === "CANCELLED" ? " (cancelled or replaced by a newer attempt)" : ""}. You can
                start a new payment from the request details page at any time — failed attempts are never charged twice.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
