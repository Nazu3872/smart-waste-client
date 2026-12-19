"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Hourglass,
  Leaf,
  Phone,
  Recycle,
  Scale,
  Truck,
  UserRound,
  Weight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton } from "@/components/ui/Skeleton";
import { PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { HorizontalBarChart, MonthlyAreaChart, StatusBars } from "@/components/charts/Charts";
import { ItemSummary } from "@/components/shared/RequestParts";
import { api, getErrorMessage } from "@/lib/api";
import { REQUEST_STATUS_LABELS } from "@/lib/constants";
import type { OperatorDashboardData } from "@/lib/types";
import {
  formatDate,
  formatNumber,
  formatTaka,
  formatWeight,
  greeting,
  personOf,
  refName,
  timeAgo,
} from "@/lib/utils";

export default function OperatorDashboardPage() {
  const [data, setData] = useState<OperatorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api<OperatorDashboardData>("/api/operator/dashboard");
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, Operator`}
        description="Your assigned pickups, collection progress and recycling workload at a glance."
        actions={
          <>
            <Link href="/operator/recycling" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream">
              <Recycle className="h-4 w-4" /> Recycling
            </Link>
            <Link href="/operator/requests" className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
              <ClipboardList className="h-4 w-4" /> My assigned requests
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
            <StatCard label="Assigned requests" value={cards ? cards.assignedRequests : "—"} icon={ClipboardList} tone="forest" loading={loading} hint="All requests assigned to you" />
            <StatCard label="New Assigned Requests" value={cards ? cards.newAssignedRequests : "—"} icon={ClipboardCheck} tone="amber" loading={loading} hint="Approved — waiting for you to confirm a schedule" />
            <StatCard label="Scheduled Pickups" value={cards ? cards.scheduledPickups : "—"} icon={CalendarClock} tone="sky" loading={loading} hint="Schedule confirmed and ready for collection" />
            <StatCard label="Collected requests" value={cards ? cards.collectedRequests : "—"} icon={Scale} tone="lime" loading={loading} hint="Collected, awaiting payment, paid or done" />
            <StatCard label="Awaiting payment" value={cards ? cards.awaitingPayment : "—"} icon={Hourglass} tone="sky" loading={loading} hint="Waiting for the customer to pay" />
            <StatCard label="Completed requests" value={cards ? cards.completedRequests : "—"} icon={CheckCircle2} tone="emerald" loading={loading} hint="Recycling fully processed" />
          </div>

          {/* Extra chips */}
          <div className="surface-card flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
            <div className="min-w-[130px]">
              <p className="text-[11px] font-medium text-muted">Total collected weight</p>
              <p className="mt-0.5 font-display text-lg font-bold text-ink">{loading && !extra ? "—" : formatWeight(extra?.collectedWeight, 1)}</p>
            </div>
            <div className="min-w-[130px]">
              <p className="text-[11px] font-medium text-muted">Recyclable recovered</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#0F6B46]">{loading && !extra ? "—" : formatWeight(extra?.recyclableWeight, 1)}</p>
            </div>
            <div className="min-w-[130px]">
              <p className="text-[11px] font-medium text-muted">Non-recyclable</p>
              <p className="mt-0.5 font-display text-lg font-bold text-ink">{loading && !extra ? "—" : formatWeight(extra?.nonRecyclableWeight, 1)}</p>
            </div>
            <div className="min-w-[130px]">
              <p className="text-[11px] font-medium text-muted">Paid · recycling pending</p>
              <p className="mt-0.5 font-display text-lg font-bold text-amber-700">{loading && !extra ? "—" : (extra?.pendingRecycling ?? 0)}</p>
            </div>
            <div className="ml-auto">
              {extra && extra.pendingRecycling > 0 ? (
                <Link href="/operator/recycling?progress=pending" className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100">
                  <Recycle className="h-3.5 w-3.5" /> {extra.pendingRecycling} paid request{extra.pendingRecycling === 1 ? "" : "s"} need recycling
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-[#0F6B46] ring-1 ring-emerald-100">
                  <Leaf className="h-3.5 w-3.5" /> Recycling queue is clear
                </span>
              )}
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 xl:grid-cols-2">
            <section className="surface-card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-base font-bold text-ink">Monthly collections</h2>
                <p className="text-xs text-muted">Actual weight you collected over the last 6 months.</p>
              </div>
              {loading ? (
                <div className="skeleton-shimmer h-[260px] w-full rounded-xl" />
              ) : (
                <MonthlyAreaChart
                  data={(data?.monthlyCollections ?? []).map((m) => ({ label: m.month, value: m.weight }))}
                  name="Collected"
                  unit="kg"
                  color="#0F6B46"
                />
              )}
            </section>

            <section className="surface-card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="font-display text-base font-bold text-ink">Waste by category</h2>
                <p className="text-xs text-muted">Actual collected weight per category across your requests.</p>
              </div>
              {loading ? (
                <div className="skeleton-shimmer h-[260px] w-full rounded-xl" />
              ) : (
                <HorizontalBarChart
                  data={(data?.wasteByCategory ?? []).map((c) => ({ name: c.name, value: c.actualWeight }))}
                  name="Collected"
                  unit="kg"
                  color="#0F6B46"
                />
              )}
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <div className="space-y-6">
              {/* Upcoming pickups */}
              <section className="surface-card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">Upcoming pickups</h2>
                    <p className="text-xs text-muted">Approved and scheduled requests that need your attention.</p>
                  </div>
                  <Link href="/operator/requests" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B46] hover:underline">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3 p-5">
                    {[0, 1, 2].map((i) => (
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
                ) : (data?.upcoming ?? []).length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No upcoming pickups"
                    description="You're all caught up. New assignments from the admin will appear here with the customer's preferred date and area."
                  />
                ) : (
                  <ul className="divide-y divide-line/70">
                    {data!.upcoming.map((r) => {
                      const customer = personOf(r.customer);
                      return (
                        <li key={r._id}>
                          <Link href={`/operator/requests/${r._id}`} className="group flex flex-col gap-3 px-5 py-4 transition hover:bg-cream/60 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-start gap-3.5">
                              <span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#C9F26B]/40 text-[#0C2B22]">
                                <Truck className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-mono text-sm font-bold text-ink group-hover:text-[#0F6B46]">{r.requestNumber}</p>
                                  <RequestStatusBadge status={r.status} />
                                </div>
                                <p className="mt-1 text-xs text-muted">
                                  {customer?.name || "Customer"} · {refName(r.pickup?.areaName, "—")} · <ItemSummary items={r.items} />
                                </p>
                                <p className="mt-1 inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                                  <span className="inline-flex items-center gap-1">
                                    <CalendarClock className="h-3 w-3" />
                                    {r.schedule?.date ? `Scheduled ${formatDate(r.schedule.date)}` : `Preferred ${formatDate(r.pickup?.preferredDate)}`}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> {r.schedule?.timeSlot || r.pickup?.preferredTimeSlot || "—"}
                                  </span>
                                  {customer?.phoneNumber ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="h-3 w-3" /> {customer.phoneNumber}
                                    </span>
                                  ) : null}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                              <p className="font-display text-sm font-bold text-ink">
                                {formatTaka(r.estimatedFee)}
                                <span className="ml-1 text-[10px] font-medium text-muted">est.</span>
                              </p>
                              <span className="text-[11px] font-semibold text-[#0F6B46] opacity-0 transition group-hover:opacity-100">Open →</span>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Recent activity */}
              <section className="surface-card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">Recent activity</h2>
                    <p className="text-xs text-muted">Requests you worked on most recently.</p>
                  </div>
                </div>
                {loading ? (
                  <div className="space-y-3 p-5">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="space-y-2 rounded-2xl border border-line/70 p-4">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-52" />
                      </div>
                    ))}
                  </div>
                ) : (data?.recent ?? []).length === 0 ? (
                  <EmptyState icon={ClipboardList} title="No activity yet" description="Assigned requests and status updates will show up here." />
                ) : (
                  <ul className="divide-y divide-line/70">
                    {data!.recent.map((r) => {
                      const customer = personOf(r.customer);
                      return (
                        <li key={r._id}>
                          <Link href={`/operator/requests/${r._id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-cream/60">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-[#0F6B46] ring-1 ring-line">
                              <UserRound className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-mono text-xs font-bold text-ink">{r.requestNumber}</p>
                                <RequestStatusBadge status={r.status} />
                                {r.paymentStatus !== "UNPAID" ? <PaymentStatusBadge status={r.paymentStatus} /> : null}
                              </div>
                              <p className="mt-1 text-[11px] text-muted">
                                {customer?.name || "Customer"} · {refName(r.pickup?.areaName, "—")} · updated {timeAgo(r.updatedAt || r.createdAt)}
                              </p>
                            </div>
                            <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatTaka(r.finalFee ?? r.estimatedFee)}</p>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            {/* Status distribution + quick links */}
            <div className="space-y-6">
              <section className="surface-card p-5">
                <h2 className="font-display text-base font-bold text-ink">Request status overview</h2>
                <p className="mb-4 text-xs text-muted">Where all your assigned requests currently stand.</p>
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
                  <StatusBars data={data?.statusDistribution ?? []} labels={REQUEST_STATUS_LABELS} hideZero />
                )}
              </section>

              <section className="surface-card p-5">
                <h2 className="font-display text-base font-bold text-ink">How your workflow runs</h2>
                <ol className="mt-4 space-y-4">
                  {[
                    { icon: CalendarClock, title: "Confirm a schedule", text: "For approved requests, pick a date and time slot for the pickup." },
                    { icon: Weight, title: "Collect & weigh", text: "Record the actual weight of every item, add notes and proof." },
                    { icon: Scale, title: "Confirm the final fee", text: "The system calculates the fee from saved prices — send it for payment." },
                    { icon: Recycle, title: "Process recycling", text: "Once paid, split each item into recyclable and non-recyclable weights." },
                    { icon: CheckCircle2, title: "Complete", text: "When every item is processed, mark the recycling as complete." },
                  ].map((s, i) => {
                    const Icon = s.icon;
                    return (
                      <li key={s.title} className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest text-lime-brand">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            <span className="mr-1.5 text-[11px] font-bold text-muted">{i + 1}.</span>
                            {s.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {data ? (
                <section className="rounded-2xl bg-forest p-5 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Your impact</p>
                  <p className="mt-2 font-display text-2xl font-bold text-[#C9F26B]">{formatNumber(extra?.collectedWeight ?? 0, 1)} kg</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/65">
                    collected in total, including {formatWeight(extra?.recyclableWeight, 1)} of recyclable material recovered for processing.
                  </p>
                </section>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
