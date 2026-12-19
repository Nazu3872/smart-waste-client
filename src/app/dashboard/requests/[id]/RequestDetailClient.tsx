"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Hourglass,
  Info,
  Mail,
  MapPin,
  Package,
  Phone,
  Receipt,
  Recycle,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { PaymentStatusBadge, RequestStatusBadge, Pill } from "@/components/ui/Badges";
import { ItemsTable, PaymentsMiniTable, RecyclingItemsTable, StatusTimeline } from "@/components/shared/RequestParts";
import { pingNotifications } from "@/components/layout/NotificationBell";
import { api, getErrorMessage } from "@/lib/api";
import { CUSTOMER_CANCELLABLE } from "@/lib/constants";
import type { CollectionRequest } from "@/lib/types";
import { formatDate, formatDateTime, formatTaka, formatWeight, personOf, refName } from "@/lib/utils";

interface CheckoutResponse {
  gatewayUrl: string;
  paymentId: string;
  transactionId: string;
}

export default function RequestDetailClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setNotFound(false);
      const data = await api<CollectionRequest & { payments?: CollectionRequest["payments"] }>(`/api/requests/${id}`);
      setRequest(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes("not found")) setNotFound(true);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCancel = () => {
    setCancelReason("");
    setCancelOpen(true);
  };

  const doCancel = async () => {
    if (!request || cancelling) return;
    setCancelling(true);
    try {
      await api(`/api/requests/${request._id}/cancel`, { method: "POST", body: { reason: cancelReason.trim() } });
      toast.success("Request cancelled successfully");
      setCancelOpen(false);
      pingNotifications();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const payNow = async () => {
    if (!request || paying) return;
    setPaying(true);
    try {
      const res = await api<CheckoutResponse>("/api/payments/checkout", { method: "POST", body: { requestId: request._id } });
      if (!res.gatewayUrl) throw new Error("The payment gateway did not return a checkout URL.");
      toast.info("Redirecting to the secure payment page…");
      window.location.href = res.gatewayUrl;
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPaying(false);
      void load();
    }
  };

  if (loading && !request) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-32" />
        <div className="surface-card space-y-3 p-6">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="surface-card space-y-4 p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
          <div className="surface-card space-y-4 p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to my requests
        </Link>
        <div className="surface-card">
          {notFound ? (
            <ErrorState
              title="Request not found"
              message="This pickup request doesn't exist or doesn't belong to your account."
              onRetry={() => void load()}
            />
          ) : (
            <ErrorState title="Couldn't load this request" message={error || "Please try again."} onRetry={() => void load()} />
          )}
        </div>
      </div>
    );
  }

  const canCancel = CUSTOMER_CANCELLABLE.includes(request.status);
  const canPay = request.status === "AWAITING_PAYMENT" && request.paymentStatus !== "PAID";
  const operator = personOf(request.assignedOperator);
  const paidPayment = (request.payments || []).find((p) => p.status === "PAID");
  const awaitingConfirmation = request.status === "COLLECTED";
  const showRecycling =
    request.status === "PAID" ||
    request.status === "COMPLETED" ||
    (request.items || []).some((it) => it.recycling?.status === "PROCESSED" || typeof it.recycling?.recyclableWeight === "number");
  const fee = typeof request.finalFee === "number" ? request.finalFee : request.estimatedFee;

  return (
    <div className="space-y-6">
      <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to my requests
      </Link>

      {/* Header card */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-bold tracking-tight text-ink sm:text-2xl">{request.requestNumber}</h1>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="mt-2 text-xs text-muted">
              Submitted {formatDateTime(request.createdAt)} ·{" "}
              {(request.items || []).length} {(request.items || []).length === 1 ? "category" : "categories"} ·{" "}
              {formatWeight(
                (request.items || []).reduce((s, it) => s + Number(it.actualWeight ?? it.estimatedWeight ?? 0), 0),
                2
              )}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Estimated fee</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">{formatTaka(request.estimatedFee)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">{typeof request.finalFee === "number" ? "Final fee" : "Final fee (after weighing)"}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {typeof request.finalFee === "number" ? formatTaka(request.finalFee) : "—"}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">{paidPayment ? "Amount paid" : "Amount due"}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {paidPayment ? formatTaka(paidPayment.amount) : request.paymentStatus === "PAID" ? formatTaka(fee) : canPay ? formatTaka(fee) : "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
            {canPay ? (
              <button
                type="button"
                onClick={() => void payNow()}
                disabled={paying}
                className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15 disabled:opacity-60"
              >
                {paying ? <Spinner className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                {paying ? "Starting checkout…" : `Pay ${formatTaka(fee)} now`}
              </button>
            ) : null}
            {canCancel ? (
              <button
                type="button"
                onClick={openCancel}
                className="btn h-11 min-h-0 gap-2 rounded-full border border-red-200 bg-white px-5 text-sm text-red-600 shadow-none hover:bg-red-50"
              >
                <Ban className="h-4 w-4" /> Cancel request
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void load()}
              className="btn h-11 min-h-0 rounded-full border border-line bg-white px-5 text-sm text-ink shadow-none hover:bg-cream"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Contextual banners */}
        {awaitingConfirmation ? (
          <div className="flex items-start gap-2.5 border-t border-amber-100 bg-amber-50/70 px-5 py-3.5 text-xs leading-relaxed text-amber-900 sm:px-6">
            <Hourglass className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Your waste has been collected and weighed. The operator is confirming your final fee of{" "}
              <span className="font-semibold">{formatTaka(request.finalFee)}</span> — once confirmed, the request moves to Awaiting
              Payment and you can pay online from this page.
            </span>
          </div>
        ) : null}
        {canPay ? (
          <div className="flex items-start gap-2.5 border-t border-orange-100 bg-orange-50/70 px-5 py-3.5 text-xs leading-relaxed text-orange-900 sm:px-6">
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Your final fee of <span className="font-semibold">{formatTaka(fee)}</span> is ready. Pay securely through Stripe or SSLCommerz — your
              request is marked as paid only after the payment is verified on our server.
            </span>
          </div>
        ) : null}
        {request.status === "PAID" ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Payment verified{paidPayment ? ` (transaction ${paidPayment.transactionId})` : ""}. Your waste is now being processed at a
              partner recycling center — results will appear here as each item is completed.
            </span>
          </div>
        ) : null}
        {request.status === "COMPLETED" ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <Recycle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>This request is complete. Every item has been collected, paid for and processed for recycling. Thank you for recycling!</span>
          </div>
        ) : null}
        {request.status === "REJECTED" ? (
          <div className="flex items-start gap-2.5 border-t border-red-100 bg-red-50/70 px-5 py-3.5 text-xs leading-relaxed text-red-800 sm:px-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This request was rejected{request.rejectionReason ? `: ${request.rejectionReason}` : "."} You&apos;re welcome to submit a new
              request with corrected details.
            </span>
          </div>
        ) : null}
        {request.status === "CANCELLED" ? (
          <div className="flex items-start gap-2.5 border-t border-stone-200 bg-stone-50 px-5 py-3.5 text-xs leading-relaxed text-stone-700 sm:px-6">
            <Ban className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This request was cancelled{request.cancellation?.by ? ` by the ${request.cancellation.by}` : ""}
              {request.cancellation?.reason ? ` — reason: ${request.cancellation.reason}` : "."}
            </span>
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          {/* Items */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                <Package className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-ink">Waste items</h2>
                <p className="text-xs text-muted">Prices below were saved when you submitted the request and are used for your final fee.</p>
              </div>
            </div>
            <ItemsTable items={request.items} />
          </section>

          {/* Recycling results */}
          {showRecycling ? (
            <section className="surface-card p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                  <Recycle className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Recycling &amp; processing</h2>
                  <p className="text-xs text-muted">How each item was split into recyclable and non-recyclable material after payment.</p>
                </div>
              </div>
              <RecyclingItemsTable items={request.items} />
            </section>
          ) : null}

          {/* Payments */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                  <Receipt className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Payment history</h2>
                  <p className="text-xs text-muted">Every payment attempt for this request, verified server-side.</p>
                </div>
              </div>
              <Link href="/dashboard/payments" className="text-xs font-semibold text-[#0F6B46] hover:underline">
                All payments
              </Link>
            </div>
            <PaymentsMiniTable payments={request.payments} compact />
            {canPay ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-xs text-muted">Final fee ready: <span className="font-semibold text-ink">{formatTaka(fee)}</span></p>
                <button type="button" onClick={() => void payNow()} disabled={paying} className="btn btn-primary btn-sm h-9 min-h-0 gap-2 rounded-full px-4 text-xs shadow-none">
                  {paying ? <Spinner className="h-3.5 w-3.5" /> : <CreditCard className="h-3.5 w-3.5" />} Pay now
                </button>
              </div>
            ) : null}
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Pickup details */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Pickup details</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Address</dt>
                  <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.pickup?.address || "—"}</dd>
                  <dd className="mt-1 text-xs text-muted">
                    {refName(request.pickup?.areaName, "—")}
                    {request.pickup?.city ? `, ${request.pickup.city}` : ""}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Preferred schedule</dt>
                  <dd className="mt-0.5 text-ink">{formatDate(request.pickup?.preferredDate)}</dd>
                  <dd className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                    <Clock className="h-3 w-3" /> {request.pickup?.preferredTimeSlot || "—"}
                  </dd>
                </div>
              </div>
              {request.pickup?.instructions ? (
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Instructions</dt>
                    <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.pickup.instructions}</dd>
                  </div>
                </div>
              ) : null}
            </dl>
          </section>

          {/* Schedule & operator */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Assigned operator &amp; schedule</h2>
            {request.schedule?.date || request.schedule?.timeSlot ? (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <div className="text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F6B46]">Confirmed schedule</p>
                  <p className="mt-0.5 font-semibold text-ink">{formatDate(request.schedule.date)}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                    <Clock className="h-3 w-3" /> {request.schedule.timeSlot || "—"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-cream/60 px-4 py-3 text-xs leading-relaxed text-muted">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <span>
                  {request.status === "REQUESTED"
                    ? "Your request is waiting for admin approval. Once approved, an operator will confirm your pickup schedule."
                    : request.status === "REJECTED" || request.status === "CANCELLED"
                      ? "No schedule was confirmed for this request."
                      : "The assigned operator hasn't confirmed a schedule yet. You'll be notified as soon as it's set."}
                </span>
              </div>
            )}

            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Operator</p>
              {operator ? (
                <div className="mt-2 flex items-center gap-3 rounded-2xl border border-line p-3">
                  {operator.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={operator.image} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-lime-brand">
                      {operator.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{operator.name}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted">
                      {operator.email ? (
                        <a href={`mailto:${operator.email}`} className="inline-flex items-center gap-1 hover:text-[#0F6B46]">
                          <Mail className="h-3 w-3" /> {operator.email}
                        </a>
                      ) : null}
                      {operator.phoneNumber ? (
                        <a href={`tel:${operator.phoneNumber}`} className="inline-flex items-center gap-1 hover:text-[#0F6B46]">
                          <Phone className="h-3 w-3" /> {operator.phoneNumber}
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-2 flex items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-3 text-xs text-muted">
                  <UserRound className="h-4 w-4" /> No operator assigned yet.
                </p>
              )}
            </div>
          </section>

          {/* Collection record */}
          {request.collection && (request.collection.collectedAt || request.collection.date) ? (
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-ink">Collection record</h2>
                <Pill tone="bg-teal-50 text-teal-700 ring-teal-200">Collected</Pill>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Collected on</dt>
                    <dd className="mt-0.5 text-ink">{formatDate(request.collection.date || request.collection.collectedAt)}</dd>
                  </div>
                </div>
                {request.collection.notes ? (
                  <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Operator notes</dt>
                      <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.collection.notes}</dd>
                    </div>
                  </div>
                ) : null}
              </dl>
              {request.collection.proofImage ? (
                <a
                  href={request.collection.proofImage}
                  target="_blank"
                  rel="noreferrer"
                  className="group mt-4 block overflow-hidden rounded-2xl border border-line bg-cream"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={request.collection.proofImage} alt="Collection proof" className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                  <span className="flex items-center justify-between px-3 py-2 text-[11px] font-medium text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0F6B46]" /> Proof of collection
                    </span>
                    <span>Open full image</span>
                  </span>
                </a>
              ) : null}
            </section>
          ) : null}

          {/* Timeline */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Status timeline</h2>
            <p className="mb-4 text-xs text-muted">Every status change on this request, newest last.</p>
            <StatusTimeline history={request.statusHistory} />
          </section>
        </div>
      </div>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => {
          if (!cancelling) setCancelOpen(false);
        }}
        title="Cancel this pickup request?"
        description={`Request ${request.requestNumber}`}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setCancelOpen(false)} disabled={cancelling} className="btn btn-ghost rounded-full">
              Keep request
            </button>
            <button
              type="button"
              onClick={() => void doCancel()}
              disabled={cancelling}
              className="btn border-0 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-60"
            >
              {cancelling ? (
                <>
                  <Spinner className="h-4 w-4" /> Cancelling…
                </>
              ) : (
                "Yes, cancel request"
              )}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          Cancelling is only possible before your waste is collected. This action cannot be undone — you would need to submit a new request
          if you change your mind.
        </p>
        <label className="mt-4 block">
          <span className="label-text-sm">
            Reason <span className="font-normal text-muted">(optional)</span>
          </span>
          <textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder="Let us know why you're cancelling (helps us improve)."
            className="textarea mt-1.5 w-full rounded-xl border-line bg-white text-sm outline-none focus:border-[#0F6B46]"
          />
        </label>
      </Modal>
    </div>
  );
}
