"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Hourglass,
  MapPin,
  Recycle,
  Truck,
  UserRound,
  Users,
  Wallet,
  Weight,
  CheckCircle2,
  PackagePlus,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentStatusBadge, Pill, RequestStatusBadge } from "@/components/ui/Badges";
import {
  DonutChart,
  HorizontalBarChart,
  MonthlyAreaChart,
  MonthlyBarChart,
  StatusBars,
} from "@/components/charts/Charts";
import { ItemSummary } from "@/components/shared/RequestParts";
import { api, getErrorMessage } from "@/lib/api";
import { PAYMENT_STATUS_LABELS, REQUEST_STATUS_LABELS } from "@/lib/constants";
import type { AdminDashboardData } from "@/lib/types";
import { formatDate, formatNumber, formatTaka, formatWeight, greeting, personOf, refName, timeAgo } from "@/lib/utils";

const PAYMENT_COLORS: Record<string, string> = {
  UNPAID: "#9CA3AF",
  PENDING: "#F2B84B",
  PAID: "#128A5A",
  FAILED: "#DC2626",
};

function ChartCard({
  title,
  subtitle,
  children,
  className,
  loading,
  height = 260,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  loading: boolean;
  height?: number;
}) {
  return (
    <section className={`surface-card p-5 sm:p-6 ${className ?? ""}`}>
      <div className="mb-4">
        <h2 className="font-display text-base font-bold text-ink">{title}</h2>
        {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
      </div>
      {loading ? <div className="skeleton-shimmer w-full rounded-xl" style={{ height }} /> : children}
    </section>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api<AdminDashboardData>("/api/admin/dashboard");
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cards = data?.cards;
  const extra = data?.extra;
  const charts = data?.charts;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, Admin`}
        description="Platform-wide overview of pickup requests, revenue, recycling performance and service coverage."
        actions={
          <>
            <Link href="/admin/requests" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
              <ClipboardList className="h-4 w-4" /> All requests
            </Link>
            <Link href="/admin/requests?status=REQUESTED" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
              <ClipboardCheck className="h-4 w-4" /> Review pending approvals
            </Link>
          </>
        }
      />

      {error && !data ? (
        <div className="surface-card">
          <ErrorState title="Couldn't load the admin dashboard" message={error} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          {/* 12 stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <StatCard label="Total requests" value={cards ? cards.totalRequests : "—"} icon={ClipboardList} tone="forest" loading={loading} hint={extra ? `${extra.cancelledOrRejected} rejected or cancelled` : undefined} />
            <StatCard label="Pending approval" value={cards ? cards.pendingApproval : "—"} icon={Hourglass} tone="amber" loading={loading} hint="Requested, waiting for review" />
            <StatCard label="Active pickups" value={cards ? cards.activePickups : "—"} icon={Truck} tone="sky" loading={loading} hint="Approved or scheduled" />
            <StatCard label="Scheduled Pickups" value={cards ? cards.scheduledPickups : "—"} icon={CalendarClock} tone="sky" loading={loading} hint="Pickup schedule confirmed" />
            <StatCard label="Awaiting payment" value={cards ? cards.awaitingPayment : "—"} icon={Clock} tone="amber" loading={loading} hint="Collected, final fee ready" />
            <StatCard label="Completed requests" value={cards ? cards.completedRequests : "—"} icon={CheckCircle2} tone="emerald" loading={loading} hint="Paid and fully recycled" />
            <StatCard label="Customers" value={cards ? cards.totalCustomers : "—"} icon={Users} tone="sand" loading={loading} hint="Registered customer accounts" />
            <StatCard label="Total Operators" value={cards ? cards.totalOperators : "—"} icon={Users} tone="sand" loading={loading} hint={cards ? `${cards.activeOperators} active operator account(s)` : "All operator accounts"} />
            <StatCard label="Active operators" value={cards ? cards.activeOperators : "—"} icon={UserRound} tone="lime" loading={loading} hint={extra ? `${extra.totalOperators} operator account(s) in total` : undefined} />
            <StatCard label="Waste collected" value={cards ? formatWeight(cards.totalWasteCollected, 1) : "—"} icon={Weight} tone="emerald" loading={loading} hint={extra ? `${formatWeight(extra.recyclableWeight, 1)} recyclable recovered` : undefined} />
            <StatCard label="Total Recycled Waste" value={cards ? formatWeight(cards.totalRecycledWaste, 1) : "—"} icon={Recycle} tone="emerald" loading={loading} hint="Recyclable material recovered and processed" />
            <StatCard label="Total revenue" value={cards ? formatTaka(cards.totalRevenue, 0) : "—"} icon={Wallet} tone="forest" loading={loading} hint={extra ? `${extra.totalPayments} verified payment(s)` : undefined} />
          </div>

          {/* Coverage chips */}
          <div className="surface-card flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                <Recycle className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted">Waste categories</p>
                <p className="font-display text-base font-bold text-ink">
                  {extra ? `${extra.activeCategories} active` : "—"}
                  <span className="ml-1 text-xs font-medium text-muted">/ {extra?.totalCategories ?? "—"} total</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted">Service areas</p>
                <p className="font-display text-base font-bold text-ink">
                  {extra ? `${extra.activeAreas} active` : "—"}
                  <span className="ml-1 text-xs font-medium text-muted">/ {extra?.totalAreas ?? "—"} total</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted">Recycling centers</p>
                <p className="font-display text-base font-bold text-ink">
                  {extra ? `${extra.activeCenters} active` : "—"}
                  <span className="ml-1 text-xs font-medium text-muted">/ {extra?.totalCenters ?? "—"} total</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#C9F26B]/45 text-[#0C2B22]">
                <Weight className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted">Recyclable / non-recyclable / unprocessed</p>
                <p className="font-display text-base font-bold text-ink">
                  {extra ? `${formatNumber(extra.recyclableWeight, 1)} / ${formatNumber(extra.nonRecyclableWeight, 1)} / ${formatNumber(extra.unprocessedWeight, 1)} kg` : "—"}
                </p>
              </div>
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              <Link href="/admin/categories" className="rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-cream">
                Categories
              </Link>
              <Link href="/admin/operators" className="rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-cream">
                Operators
              </Link>
              <Link href="/admin/areas" className="rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-cream">
                Areas
              </Link>
              <Link href="/admin/recycling-centers" className="rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-cream">
                Centers
              </Link>
            </div>
          </div>

          {/* Charts row 1 */}
          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard title="Monthly waste collected" subtitle="Actual collected weight over the last 6 months." loading={loading}>
              <MonthlyAreaChart
                data={(charts?.monthlyWaste ?? []).map((m) => ({ label: m.month, value: m.weight }))}
                name="Waste collected"
                unit="kg"
                color="#0F6B46"
              />
            </ChartCard>
            <ChartCard title="Monthly Collection Requests" subtitle="Pickup requests with collected items per month." loading={loading}>
              <MonthlyBarChart
                data={(charts?.monthlyWaste ?? []).map((m) => ({ label: m.month, value: m.requests }))}
                name="Collection requests"
                unit="requests"
                color="#4A9BB8"
                formatter={(n) => formatNumber(n, 0)}
              />
            </ChartCard>
            <ChartCard title="Monthly revenue" subtitle="Verified payments received over the last 6 months." loading={loading}>
              <MonthlyBarChart
                data={(charts?.monthlyRevenue ?? []).map((m) => ({ label: m.month, value: m.revenue }))}
                name="Revenue"
                unit="৳"
                color="#0C2B22"
                formatter={(n) => formatTaka(n, 0)}
              />
            </ChartCard>
          </div>

          {/* Charts row 2 */}
          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Waste by category"
              subtitle="Actual collected weight per category."
              loading={loading}
              className="xl:col-span-1"
              height={Math.max(240, (charts?.wasteByCategory?.length ?? 0) * 46 + 40)}
            >
              <HorizontalBarChart
                data={(charts?.wasteByCategory ?? []).map((c) => ({ name: c.name, value: c.actualWeight }))}
                name="Collected"
                unit="kg"
                color="#0F6B46"
              />
            </ChartCard>
            <ChartCard title="Recyclable vs non-recyclable" subtitle="Share of collected weight processed so far." loading={loading}>
              <DonutChart
                data={(charts?.recyclableVsNonRecyclable ?? []).map((d) => ({ name: d.name, value: d.value }))}
                colors={["#0F6B46", "#D97A6C", "#F2B84B"]}
                unit="kg"
                height={220}
              />
            </ChartCard>
            <div className="space-y-6">
              <ChartCard title="Request status distribution" subtitle="All requests by current status." loading={loading} height={200}>
                <StatusBars data={charts?.statusDistribution ?? []} labels={REQUEST_STATUS_LABELS} hideZero />
              </ChartCard>
              <ChartCard title="Payment status distribution" subtitle="Requests by payment status." loading={loading} height={140}>
                <StatusBars
                  data={charts?.paymentDistribution ?? []}
                  labels={PAYMENT_STATUS_LABELS}
                  colors={PAYMENT_COLORS}
                  hideZero
                />
              </ChartCard>
            </div>
          </div>

          {/* Recent requests */}
          <section className="surface-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Latest requests</h2>
                <p className="text-xs text-muted">The newest pickup requests submitted by customers.</p>
              </div>
              <Link href="/admin/requests" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B46] hover:underline">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading ? (
              <div className="divide-y divide-line/70">
                {[0, 1, 2, 3].map((i) => (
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
            ) : (data?.recentRequests ?? []).length === 0 ? (
              <EmptyState
                icon={PackagePlus}
                title="No pickup requests yet"
                description="When customers submit pickup requests they will appear here for approval and operator assignment."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                      <th className="px-5 py-3 font-semibold">Request</th>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Items &amp; area</th>
                      <th className="px-4 py-3 font-semibold">Operator</th>
                      <th className="px-4 py-3 text-right font-semibold">Fee</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {data!.recentRequests.map((r) => {
                      const customer = personOf(r.customer);
                      const operator = personOf(r.assignedOperator);
                      return (
                        <tr key={r._id} className="transition hover:bg-cream/40">
                          <td className="px-5 py-3.5">
                            <Link href={`/admin/requests/${r._id}`} className="font-mono text-xs font-bold text-ink hover:text-[#0F6B46]">
                              {r.requestNumber}
                            </Link>
                            <p className="mt-0.5 text-[11px] text-muted">{timeAgo(r.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-semibold text-ink">{customer?.name || "—"}</p>
                            <p className="mt-0.5 text-[11px] text-muted">{customer?.email || "—"}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <ItemSummary items={r.items} />
                            <p className="mt-0.5 text-[11px] text-muted">
                              {refName(r.pickup?.areaName, "—")} · {formatDate(r.pickup?.preferredDate)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted">{operator?.name || <span className="text-amber-700">Unassigned</span>}</td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-ink">
                            {formatTaka(r.finalFee ?? r.estimatedFee)}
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
            )}
          </section>

          {/* Tables: area-wise & center performance */}
          <div className="grid gap-6 xl:grid-cols-2">
            <section className="surface-card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-display text-base font-bold text-ink">Area-wise performance</h2>
                <p className="text-xs text-muted">Requests, collected waste and revenue for each service area.</p>
              </div>
              {loading ? (
                <div className="space-y-3 p-5">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-9 w-full rounded-lg" />
                  ))}
                </div>
              ) : (charts?.areaWise ?? []).length === 0 ? (
                <EmptyState icon={MapPin} title="No area data yet" description="Area statistics appear once customers start requesting pickups." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        <th className="px-5 py-3 font-semibold">Area</th>
                        <th className="px-3 py-3 text-right font-semibold">Requests</th>
                        <th className="px-3 py-3 text-right font-semibold">Completed</th>
                        <th className="px-3 py-3 text-right font-semibold">In progress</th>
                        <th className="px-3 py-3 text-right font-semibold">Waste</th>
                        <th className="px-5 py-3 text-right font-semibold">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {charts!.areaWise.map((a) => (
                        <tr key={String(a.areaId)} className="transition hover:bg-cream/40">
                          <td className="px-5 py-3">
                            <p className="text-xs font-semibold text-ink">{a.areaName || "—"}</p>
                            <p className="text-[11px] text-muted">{a.city || "—"}</p>
                          </td>
                          <td className="px-3 py-3 text-right text-xs font-semibold tabular-nums text-ink">{a.totalRequests}</td>
                          <td className="px-3 py-3 text-right text-xs tabular-nums text-[#0F6B46]">{a.completed}</td>
                          <td className="px-3 py-3 text-right text-xs tabular-nums text-amber-700">{a.inProgress}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right text-xs tabular-nums text-ink">{formatWeight(a.totalWaste, 1)}</td>
                          <td className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold tabular-nums text-ink">{formatTaka(a.revenue, 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Recycling center performance</h2>
                  <p className="text-xs text-muted">Processed items and recovered material per partner center.</p>
                </div>
                <Link href="/admin/recycling-centers" className="text-xs font-semibold text-[#0F6B46] hover:underline">
                  Manage
                </Link>
              </div>
              {loading ? (
                <div className="space-y-3 p-5">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-9 w-full rounded-lg" />
                  ))}
                </div>
              ) : (charts?.recyclingCenterPerformance ?? []).length === 0 ? (
                <EmptyState icon={Building2} title="No recycling centers yet" description="Add recycling centers so operators can record where items are processed." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        <th className="px-5 py-3 font-semibold">Center</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-3 py-3 text-right font-semibold">Items</th>
                        <th className="px-3 py-3 text-right font-semibold">Requests</th>
                        <th className="px-3 py-3 text-right font-semibold">Recyclable</th>
                        <th className="px-5 py-3 text-right font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {charts!.recyclingCenterPerformance.map((c) => (
                        <tr key={String(c.centerId)} className="transition hover:bg-cream/40">
                          <td className="px-5 py-3">
                            <p className="text-xs font-semibold text-ink">{c.centerName}</p>
                            <p className="text-[11px] text-muted">{c.city || "—"}</p>
                          </td>
                          <td className="px-3 py-3">
                            <Pill tone={c.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-stone-100 text-stone-600 ring-stone-200"}>
                              {c.isActive ? "Active" : "Inactive"}
                            </Pill>
                          </td>
                          <td className="px-3 py-3 text-right text-xs tabular-nums text-ink">{c.processedItems}</td>
                          <td className="px-3 py-3 text-right text-xs tabular-nums text-ink">{c.requests}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-right text-xs tabular-nums text-[#0F6B46]">{formatWeight(c.recyclableWeight, 1)}</td>
                          <td className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold tabular-nums text-ink">{formatWeight(c.totalWeight, 1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
