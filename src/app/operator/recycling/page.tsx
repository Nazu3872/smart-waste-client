"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Recycle, RefreshCw, Search, UserRound, Weight, X } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { apiEnvelope, getErrorMessage } from "@/lib/api";
import { useDebouncedValue } from "@/lib/hooks";
import type { OperatorRecyclingRequest, Pagination as PaginationMeta } from "@/lib/types";
import { buildQuery, formatTaka, formatWeight, personOf, timeAgo } from "@/lib/utils";

const PROGRESS_TABS = [
  { value: "", label: "All paid & completed" },
  { value: "pending", label: "Pending recycling" },
  { value: "completed", label: "Completed" },
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "weight_high", label: "Fee: high to low" },
];

export default function OperatorRecyclingPage() {
  const [items, setItems] = useState<OperatorRecyclingRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), progress, sort });
      const res = await apiEnvelope<OperatorRecyclingRequest[]>(`/api/operator/recycling${q}`);
      setItems(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, progress, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, progress, sort]);

  const hasFilters = Boolean(search.trim() || progress);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recycling Processing"
        description="Paid requests waiting to be processed. For every item, record the recyclable and non-recyclable weights and the recycling center — then complete the request."
        actions={
          <Link href="/operator/dashboard" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
            Dashboard
          </Link>
        }
      />

      {/* Tabs + filters */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {PROGRESS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setProgress(tab.value)}
              className={
                progress === tab.value
                  ? "rounded-full bg-forest px-4 py-2 text-xs font-semibold text-[#C9F26B]"
                  : "rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-[#3b4a43] transition hover:bg-cream"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Search recycling requests</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by request number or customer…"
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
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-52"
              aria-label="Sort recycling requests"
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
      </div>

      {/* List */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load recycling requests" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                  <Skeleton className="h-2 w-48 rounded-full" />
                </div>
                <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No recycling records match your filters"
              description="Try a different tab, search term or sort order."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setProgress("");
                  }}
                  className="btn btn-outline btn-sm rounded-full border-line"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={Recycle}
              title="Nothing to recycle yet"
              description="Once a customer pays for a request assigned to you, it will show up here so you can record how each item was processed."
            />
          )
        ) : (
          <>
            <ul className="divide-y divide-line/70">
              {items.map((r) => {
                const customer = personOf(r.customer);
                const done = r.progress.total > 0 && r.progress.processed >= r.progress.total;
                const pct = r.progress.total > 0 ? Math.round((r.progress.processed / r.progress.total) * 100) : 0;
                const weight = (r.items || []).reduce((s, it) => s + Number(it.actualWeight || 0), 0);
                return (
                  <li key={r._id} className="px-4 py-4 transition hover:bg-cream/40 sm:px-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span
                          className={
                            done
                              ? "mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]"
                              : "mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#C9F26B]/40 text-[#0C2B22]"
                          }
                        >
                          {done ? <CheckCircle2 className="h-5 w-5" /> : <Recycle className="h-5 w-5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/operator/recycling/${r._id}`} className="font-mono text-sm font-bold text-ink hover:text-[#0F6B46]">
                              {r.requestNumber}
                            </Link>
                            <RequestStatusBadge status={r.status} />
                            <PaymentStatusBadge status={r.paymentStatus} />
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                            <span className="inline-flex items-center gap-1">
                              <UserRound className="h-3.5 w-3.5" /> {customer?.name || "Customer"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Weight className="h-3.5 w-3.5" /> {formatWeight(weight, 2)} collected
                            </span>
                            <span>Paid {formatTaka(r.finalFee)}</span>
                            <span>· {timeAgo(r.createdAt)}</span>
                          </p>
                          <div className="mt-2.5 max-w-sm">
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className="font-medium text-muted">
                                {r.progress.processed} of {r.progress.total} item{r.progress.total === 1 ? "" : "s"} processed
                              </span>
                              <span className="font-semibold tabular-nums text-ink">{pct}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-sand">
                              <div
                                className={done ? "h-full rounded-full bg-[#0F6B46]" : "h-full rounded-full bg-[#C9F26B]"}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 lg:flex-col lg:items-end">
                        <Link
                          href={`/operator/recycling/${r._id}`}
                          className={
                            done
                              ? "inline-flex items-center gap-1 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-cream"
                              : "inline-flex items-center gap-1 rounded-full bg-[#0F6B46] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0c5a3a]"
                          }
                        >
                          {done ? "View record" : "Process recycling"} <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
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
