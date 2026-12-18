"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  PackagePlus,
  Recycle,
  Truck,
  Wallet,
  Weight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { RequestStatusBadge, PaymentStatusBadge } from "@/components/ui/Badges";
import { StatusBars } from "@/components/charts/Charts";
import { ItemSummary } from "@/components/shared/RequestParts";
import { api, getErrorMessage } from "@/lib/api";
import { REQUEST_STATUS_LABELS } from "@/lib/constants";
import type { CustomerDashboardData } from "@/lib/types";
import { formatDate, formatTaka, formatWeight, greeting, refName, timeAgo } from "@/lib/utils";

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api<CustomerDashboardData>("/api/customer/dashboard");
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()} 👋`}
        description="Here's an overview of your pickups, payments and recycling impact."
        actions={
          <>
            <Link href="/dashboard/requests" className="btn h-10 min-h-0 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
              <ClipboardList className="h-4 w-4" /> My requests
            </Link>
            <Link href="/dashboard/request-pickup" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
              <PackagePlus className="h-4 w-4" /> Request Pickup
            </Link>
          </>
        }
      />

      {error && !data ? (
        <div className="surface-card">
          <ErrorState title="Couldn't load your dashboard" message={error} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          {/* 6 stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Total requests" value={cards ? cards.totalRequests : "—"} icon={ClipboardList} tone="forest" loading={loading} hint="All pickups you've submitted" />
            <StatCard label="Pending approval" value={cards ? cards.pendingRequests : "—"} icon={CalendarDays} tone="amber" loading={loading} hint="Requested or approved, awaiting scheduling" />
            <StatCard label="Scheduled pickups" value={cards ? cards.scheduledPickups : "—"} icon={Truck} tone="sky" loading={loading} hint="Confirmed and waiting for collection" />
            <StatCard label="Completed pickups" value={cards ? cards.completedCollections : "—"} icon={CheckCircle2} tone="emerald" loading={loading} hint="Collected, paid and recycled" />
            <StatCard label="Waste collected" value={cards ? formatWeight(cards.totalWasteCollected, 1) : "—"} icon={Weight} tone="lime" loading={loading} hint="Actual weight recorded at pickup" />
            <StatCard label="Total amount paid" value={cards ? formatTaka(cards.totalAmountPaid, 0) : "—"} icon={Wallet} tone="forest" loading={loading} hint={data ? `${data.paymentsCount} verified payment(s)` : undefined} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            {/* Recent requests */}
            <section className="surface-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Recent requests</h2>
                  <p className="text-xs text-muted">Your latest pickup requests and where they stand.</p>
                </div>
                <Link href="/dashboard/requests" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B46] hover:underline">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3 p-5">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4 rounded-2xl border border-line/70 p-4">
                      <Skeleton className="h-11 w-11 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-56" />
                      </div>
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : !data || data.recentRequests.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  title="No pickup requests yet"
                  description="Schedule your first doorstep pickup and we'll handle the rest — you only pay after we weigh your waste."
                  action={
                    <Link href="/dashboard/request-pickup" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                      <PackagePlus className="h-4 w-4" /> Request your first pickup
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-line/70">
                  {data.recentRequests.map((r) => (
                    <li key={r._id}>
                      <Link href={`/dashboard/requests/${r._id}`} className="group flex flex-col gap-3 px-5 py-4 transition hover:bg-cream/60 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#C9F26B]/40 text-[#0C2B22]">
                            <Recycle className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-mono text-sm font-bold text-ink group-hover:text-[#0F6B46]">{r.requestNumber}</p>
                              <RequestStatusBadge status={r.status} />
                            </div>
                            <p className="mt-1 text-xs text-muted">
                              <ItemSummary items={r.items} /> · {refName(r.pickup?.areaName, "—")} ·{" "}
                              {formatDate(r.schedule?.date || r.pickup?.preferredDate)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                          <p className="font-display text-sm font-bold text-ink">
                            {formatTaka(r.finalFee ?? r.estimatedFee)}
                            <span className="ml-1 text-[10px] font-medium text-muted">{typeof r.finalFee === "number" ? "final" : "est."}</span>
                          </p>
                          <div className="flex items-center gap-2">
                            {r.paymentStatus !== "UNPAID" ? <PaymentStatusBadge status={r.paymentStatus} /> : null}
                            <span className="text-[11px] text-muted">{timeAgo(r.createdAt)}</span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="space-y-6">
              {/* Status overview */}
              <section className="surface-card p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">Status overview</h2>
                    <p className="text-xs text-muted">All your requests by current status.</p>
                  </div>
                </div>
                {loading ? (
                  <div className="space-y-4">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div key={i} className="space-y-1.5">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-2 w-full rounded-full" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <StatusBars data={data?.statusOverview ?? []} labels={REQUEST_STATUS_LABELS} hideZero />
                )}
              </section>

              {/* Quick actions */}
              <section className="surface-card p-5">
                <h2 className="font-display text-base font-bold text-ink">Quick actions</h2>
                <p className="text-xs text-muted">Jump straight to what you need.</p>
                <div className="mt-4 grid gap-2.5">
                  <Link href="/dashboard/request-pickup" className="group flex items-center gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3 transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest text-lime-brand">
                      <PackagePlus className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">Request a pickup</span>
                      <span className="block text-xs text-muted">Choose categories, weight and a time slot.</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-[#0F6B46]" />
                  </Link>
                  <Link href="/dashboard/payments" className="group flex items-center gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3 transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                      <CreditCard className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">Payments &amp; receipts</span>
                      <span className="block text-xs text-muted">Review verified payments and attempts.</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-[#0F6B46]" />
                  </Link>
                  <Link href="/dashboard/assistant" className="group flex items-center gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3 transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#C9F26B]/45 text-[#0C2B22]">
                      <Bot className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">Ask EcoBot</span>
                      <span className="block text-xs text-muted">Waste sorting tips and recycling guidance.</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-[#0F6B46]" />
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
