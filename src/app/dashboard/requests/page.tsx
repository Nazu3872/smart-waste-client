"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, PackagePlus, RefreshCw, Search, X } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { ItemSummary } from "@/components/shared/RequestParts";
import { apiEnvelope, getErrorMessage } from "@/lib/api";
import { REQUEST_STATUSES, REQUEST_STATUS_LABELS } from "@/lib/constants";
import { useDebouncedValue } from "@/lib/hooks";
import type { CollectionRequest, Pagination as PaginationMeta } from "@/lib/types";
import { buildQuery, formatDate, formatTaka, refName, timeAgo } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "fee_high", label: "Estimated fee: high to low" },
  { value: "fee_low", label: "Estimated fee: low to high" },
];

export default function CustomerRequestsPage() {
  const [items, setItems] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), status, sort });
      const res = await apiEnvelope<CollectionRequest[]>(`/api/requests${q}`);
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

  const hasFilters = Boolean(search.trim() || status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Requests"
        description="Search, filter and follow every pickup request from submission to recycling."
        actions={
          <Link href="/dashboard/request-pickup" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
            <PackagePlus className="h-4 w-4" /> Request Pickup
          </Link>
        }
      />

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search by request number</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by request number (e.g. SW-2026…)"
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
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-48"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {REQUEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REQUEST_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-56"
            aria-label="Sort requests"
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

      {/* Table */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load your requests" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
                <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No requests match your filters"
              description="Try a different request number or clear the status filter to see everything."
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
              icon={ClipboardList}
              title="You haven't requested a pickup yet"
              description="Once you submit a pickup request it will show up here with live status updates."
              action={
                <Link href="/dashboard/request-pickup" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                  <PackagePlus className="h-4 w-4" /> Request Pickup
                </Link>
              }
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Request</th>
                    <th className="px-4 py-3 font-semibold">Items</th>
                    <th className="px-4 py-3 font-semibold">Area</th>
                    <th className="px-4 py-3 font-semibold">Pickup date</th>
                    <th className="px-4 py-3 text-right font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((r) => (
                    <tr key={r._id} className="transition hover:bg-cream/40">
                      <td className="px-5 py-3.5">
                        <Link href={`/dashboard/requests/${r._id}`} className="font-mono text-xs font-bold text-ink hover:text-[#0F6B46]">
                          {r.requestNumber}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-muted">{timeAgo(r.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <ItemSummary items={r.items} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">{refName(r.pickup?.areaName, "—")}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">
                        {formatDate(r.schedule?.date || r.pickup?.preferredDate)}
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
                          href={`/dashboard/requests/${r._id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                        >
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line/70 md:hidden">
              {items.map((r) => (
                <li key={r._id}>
                  <Link href={`/dashboard/requests/${r._id}`} className="block px-4 py-4 transition hover:bg-cream/50">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-xs font-bold text-ink">{r.requestNumber}</p>
                      <RequestStatusBadge status={r.status} />
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      <ItemSummary items={r.items} />
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-muted">
                        {refName(r.pickup?.areaName, "—")} · {formatDate(r.schedule?.date || r.pickup?.preferredDate)}
                      </span>
                      <span className="font-semibold text-ink">{formatTaka(r.finalFee ?? r.estimatedFee)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {pagination ? <Pagination pagination={pagination} onPageChange={setPage} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
