"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  ClipboardList,
  MapPin,
  RefreshCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { ItemSummary } from "@/components/shared/RequestParts";
import { apiEnvelope, getErrorMessage } from "@/lib/api";
import {
  PAYMENT_STATUS_LABELS,
  REQUEST_STATUSES,
  REQUEST_STATUS_LABELS,
} from "@/lib/constants";
import { useDebouncedValue } from "@/lib/hooks";
import type { CollectionRequest, Pagination as PaginationMeta, PaymentStatus } from "@/lib/types";
import { buildQuery, formatDate, formatTaka, personOf, refName, timeAgo } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest assigned" },
  { value: "oldest", label: "Oldest first" },
  { value: "pickup_date", label: "Pickup date (soonest)" },
  { value: "fee_high", label: "Estimated fee: high to low" },
  { value: "fee_low", label: "Estimated fee: low to high" },
];

const PAYMENT_FILTERS: PaymentStatus[] = ["UNPAID", "PENDING", "PAID", "FAILED"];

export default function OperatorRequestsPage() {
  const [items, setItems] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({
        page,
        limit: 8,
        search: debouncedSearch.trim(),
        status,
        paymentStatus,
        sort,
      });
      const res = await apiEnvelope<CollectionRequest[]>(`/api/operator/requests${q}`);
      setItems(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, paymentStatus, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, paymentStatus, sort]);

  const hasFilters = Boolean(search.trim() || status || paymentStatus);
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPaymentStatus("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Requests"
        description="Every pickup request assigned to you. Search, filter and open a request to schedule, collect and record recycling."
        actions={
          <Link href="/operator/dashboard" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
            Dashboard
          </Link>
        }
      />

      {/* Filters */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Search assigned requests</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by request number, customer, area or city…"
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
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="btn h-11 min-h-0 gap-2 self-start rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50 lg:self-auto"
          >
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Filter by request status"
          >
            <option value="">All request statuses</option>
            {REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REQUEST_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Filter by payment status"
          >
            <option value="">All payment statuses</option>
            {PAYMENT_FILTERS.map((s) => (
              <option key={s} value={s}>
                {PAYMENT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Sort assigned requests"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className="btn h-11 min-h-0 gap-2 rounded-full border border-line bg-white text-xs text-ink shadow-none hover:bg-cream disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        </div>
      </div>

      {/* List */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load your assigned requests" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="hidden h-11 w-11 rounded-xl sm:block" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
                <Skeleton className="hidden h-6 w-24 rounded-full md:block" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No assigned requests match your filters"
              description="Try a different search term or clear the status and payment filters to see all your requests."
              action={
                <button type="button" onClick={clearFilters} className="btn btn-outline btn-sm rounded-full border-line">
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No requests assigned yet"
              description="When the admin approves a customer request and assigns it to you, it will appear here so you can confirm a schedule."
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1020px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Request</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Items</th>
                    <th className="px-4 py-3 font-semibold">Pickup schedule</th>
                    <th className="px-4 py-3 text-right font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((r) => {
                    const customer = personOf(r.customer);
                    return (
                      <tr key={r._id} className="align-top transition hover:bg-cream/40">
                        <td className="px-5 py-3.5">
                          <Link href={`/operator/requests/${r._id}`} className="font-mono text-xs font-bold text-ink hover:text-[#0F6B46]">
                            {r.requestNumber}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-muted">{timeAgo(r.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-xs font-semibold text-ink">{customer?.name || "—"}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{customer?.phoneNumber || customer?.email || "—"}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <ItemSummary items={r.items} />
                          <p className="mt-0.5 text-[11px] text-muted">{refName(r.pickup?.areaName, "—")}</p>
                          {r.pickup?.address ? (
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{r.pickup.address}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5">
                          {r.schedule?.date ? (
                            <>
                              <p className="whitespace-nowrap text-xs font-semibold text-ink">{formatDate(r.schedule.date)}</p>
                              <p className="mt-0.5 text-[11px] text-muted">{r.schedule.timeSlot || "—"}</p>
                            </>
                          ) : (
                            <>
                              <p className="whitespace-nowrap text-xs text-ink">{formatDate(r.pickup?.preferredDate)}</p>
                              <p className="mt-0.5 text-[11px] text-muted">Preferred · {r.pickup?.preferredTimeSlot || "—"}</p>
                            </>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <p className="font-semibold tabular-nums text-ink">{formatTaka(r.finalFee ?? r.estimatedFee)}</p>
                          <p className="text-[10px] text-muted">{typeof r.finalFee === "number" ? "final" : "estimated"}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col items-start gap-1.5">
                            <RequestStatusBadge status={r.status} />
                            {r.paymentStatus !== "UNPAID" ? <PaymentStatusBadge status={r.paymentStatus} /> : null}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/operator/requests/${r._id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            Manage <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet cards */}
            <ul className="divide-y divide-line/70 lg:hidden">
              {items.map((r) => {
                const customer = personOf(r.customer);
                return (
                  <li key={r._id}>
                    <Link href={`/operator/requests/${r._id}`} className="block px-4 py-4 transition hover:bg-cream/50">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-xs font-bold text-ink">{r.requestNumber}</p>
                        <RequestStatusBadge status={r.status} />
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink">
                        <UserRound className="h-3.5 w-3.5 text-muted" /> {customer?.name || "—"}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0" /> {refName(r.pickup?.areaName, "—")} · <ItemSummary items={r.items} />
                      </p>
                      {r.pickup?.address ? (
                        <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {r.pickup.address}
                        </p>
                      ) : null}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                          <CalendarClock className="h-3.5 w-3.5" />
                          {r.schedule?.date ? formatDate(r.schedule.date) : `Preferred ${formatDate(r.pickup?.preferredDate)}`}
                        </span>
                        <span className="font-semibold tabular-nums text-ink">{formatTaka(r.finalFee ?? r.estimatedFee)}</span>
                      </div>
                      {r.paymentStatus !== "UNPAID" ? (
                        <div className="mt-2">
                          <PaymentStatusBadge status={r.paymentStatus} />
                        </div>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {pagination ? <Pagination pagination={pagination} onPageChange={setPage} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
