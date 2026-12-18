"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { api, apiEnvelope, getErrorMessage } from "@/lib/api";
import { PAYMENT_STATUS_LABELS, REQUEST_STATUSES, REQUEST_STATUS_LABELS } from "@/lib/constants";
import { useDebouncedValue } from "@/lib/hooks";
import type { CollectionRequest, Option, Pagination as PaginationMeta, PaymentStatus } from "@/lib/types";
import { buildQuery, formatDate, formatTaka, personOf, refName, timeAgo } from "@/lib/utils";

const PAYMENT_FILTERS: PaymentStatus[] = ["UNPAID", "PENDING", "PAID", "FAILED"];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Recently updated" },
  { value: "pickup_date", label: "Preferred pickup date (soonest)" },
  { value: "fee_high", label: "Estimated fee: high to low" },
  { value: "fee_low", label: "Estimated fee: low to high" },
  { value: "final_high", label: "Final fee: high to low" },
];

export default function AdminRequestsClient() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "";
  const initialPaymentStatus = searchParams.get("paymentStatus") || "";
  const initialOperatorId = searchParams.get("operatorId") || "";
  const initialAreaId = searchParams.get("areaId") || "";

  const [items, setItems] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState(initialPaymentStatus);
  const [operatorId, setOperatorId] = useState(initialOperatorId);
  const [areaId, setAreaId] = useState(initialAreaId);
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);

  const [operators, setOperators] = useState<Option[]>([]);
  const [areas, setAreas] = useState<Option[]>([]);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    try {
      setOptionsError(null);
      const [ops, ars] = await Promise.all([
        api<Option[]>("/api/admin/operators/options"),
        api<Option[]>("/api/admin/areas/options"),
      ]);
      setOperators(ops || []);
      setAreas(ars || []);
    } catch (err) {
      setOptionsError(getErrorMessage(err));
    }
  }, []);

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
        operatorId,
        areaId,
        sort,
      });
      const res = await apiEnvelope<CollectionRequest[]>(`/api/admin/requests${q}`);
      setItems(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, paymentStatus, operatorId, areaId, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, paymentStatus, operatorId, areaId, sort]);

  const hasFilters = Boolean(search.trim() || status || paymentStatus || operatorId || areaId);
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setOperatorId("");
    setAreaId("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Pickup Requests"
        description="Search, filter and review every pickup request on the platform. Open a request to approve and assign an operator, reject, reassign or cancel it."
        actions={
          <>
            <Link
              href="/admin/dashboard"
              className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream"
            >
              Dashboard
            </Link>
            <Link
              href="/admin/requests?status=REQUESTED"
              className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none"
            >
              Pending approval
            </Link>
          </>
        }
      />

      {/* Quick status chips */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { value: "", label: "All requests" },
            { value: "REQUESTED", label: "Pending approval" },
            { value: "APPROVED", label: "Approved" },
            { value: "SCHEDULED", label: "Scheduled" },
            { value: "AWAITING_PAYMENT", label: "Awaiting payment" },
            { value: "PAID", label: "Paid" },
            { value: "COMPLETED", label: "Completed" },
          ] as { value: string; label: string }[]
        ).map((chip) => (
          <button
            key={chip.value}
            type="button"
            onClick={() => setStatus(chip.value)}
            className={
              status === chip.value
                ? "rounded-full bg-forest px-4 py-2 text-xs font-semibold text-[#C9F26B]"
                : "rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-[#3b4a43] transition hover:bg-cream"
            }
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Search requests</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by request number, customer, operator, area, city or address…"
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
            value={operatorId}
            onChange={(e) => setOperatorId(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Filter by operator"
          >
            <option value="">All operators</option>
            {operators.map((op) => (
              <option key={op.id} value={op.id}>
                {op.name}
              </option>
            ))}
          </select>
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Filter by service area"
          >
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.city ? `, ${a.city}` : ""}
                {a.isActive === false ? " (inactive)" : ""}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46]"
            aria-label="Sort requests"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {optionsError ? (
            <p className="text-[11px] font-medium text-amber-700">Couldn&apos;t load operator/area options: {optionsError}</p>
          ) : (
            <span className="text-[11px] text-muted">
              Advanced search looks across request numbers, customers, operators, areas and addresses.
            </span>
          )}
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className="btn h-9 min-h-0 gap-1.5 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        </div>
      </div>

      {/* List */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load requests" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="hidden h-11 w-11 rounded-xl sm:block" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-72" />
                </div>
                <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                <Skeleton className="h-8 w-24 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No requests match your filters"
              description="Try a different search term or clear the status, payment, operator or area filters."
              action={
                <button type="button" onClick={clearFilters} className="btn btn-outline btn-sm rounded-full border-line">
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No pickup requests yet"
              description="When customers submit pickup requests they will appear here for approval and operator assignment."
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1180px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Request</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Items &amp; area</th>
                    <th className="px-4 py-3 font-semibold">Operator</th>
                    <th className="px-4 py-3 font-semibold">Pickup date</th>
                    <th className="px-4 py-3 text-right font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((r) => {
                    const customer = personOf(r.customer);
                    const operator = personOf(r.assignedOperator);
                    return (
                      <tr key={r._id} className="align-top transition hover:bg-cream/40">
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/admin/requests/${r._id}`}
                            className="font-mono text-xs font-bold text-ink hover:text-[#0F6B46]"
                          >
                            {r.requestNumber}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-muted">{timeAgo(r.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-xs font-semibold text-ink">{customer?.name || "—"}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{customer?.email || customer?.phoneNumber || "—"}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <ItemSummary items={r.items} />
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted">
                            <MapPin className="h-3 w-3" /> {refName(r.pickup?.areaName, "—")}
                            {r.pickup?.city ? `, ${r.pickup.city}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {operator ? (
                            <>
                              <p className="font-semibold text-ink">{operator.name}</p>
                              <p className="mt-0.5 text-[11px] text-muted">{operator.email || "—"}</p>
                            </>
                          ) : (
                            <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {r.schedule?.date ? (
                            <>
                              <p className="whitespace-nowrap text-xs font-semibold text-ink">{formatDate(r.schedule.date)}</p>
                              <p className="mt-0.5 text-[11px] text-muted">Scheduled · {r.schedule.timeSlot || "—"}</p>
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
                            href={`/admin/requests/${r._id}`}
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
                const operator = personOf(r.assignedOperator);
                return (
                  <li key={r._id}>
                    <Link href={`/admin/requests/${r._id}`} className="block px-4 py-4 transition hover:bg-cream/50">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-xs font-bold text-ink">{r.requestNumber}</p>
                        <RequestStatusBadge status={r.status} />
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-ink">
                        <UserRound className="h-3.5 w-3.5 text-muted" /> {customer?.name || "—"}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5" /> {refName(r.pickup?.areaName, "—")} · <ItemSummary items={r.items} />
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        Operator: {operator?.name || <span className="font-semibold text-amber-700">Unassigned</span>}
                      </p>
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
