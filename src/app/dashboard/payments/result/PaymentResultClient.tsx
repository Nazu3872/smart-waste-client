"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  Hourglass,
  Receipt,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Spinner } from "@/components/ui/Skeleton";
import { PaymentRecordBadge, PaymentStatusBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { api, ApiError, getErrorMessage } from "@/lib/api";
import type { PaymentResultData } from "@/lib/types";
import { formatDateTime, formatTaka } from "@/lib/utils";

type Phase = "loading" | "success" | "failed" | "cancelled" | "pending" | "invalid" | "error";

const POLL_LIMIT = 5;
const POLL_INTERVAL_MS = 2500;

export default function PaymentResultClient() {
  const searchParams = useSearchParams();
  const tranId = (searchParams.get("tran_id") || "").trim();
  const stateParam = (searchParams.get("state") || "").toLowerCase();

  const [payment, setPayment] = useState<PaymentResultData | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const pollsRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyPayment = useCallback((p: PaymentResultData | null) => {
    setPayment(p);
    if (p?.status === "PAID") {
      setPhase("success");
      return "done" as const;
    }
    if (p?.status === "FAILED") {
      setPhase("failed");
      return "done" as const;
    }
    if (p?.status === "CANCELLED") {
      setPhase("cancelled");
      return "done" as const;
    }
    if (stateParam === "success" || stateParam === "failed" || stateParam === "cancelled" || stateParam === "pending") {
      setPhase(stateParam as Phase);
    } else {
      setPhase(p ? "pending" : "invalid");
    }
    return p?.status === "PENDING" ? ("pending" as const) : ("done" as const);
  }, [stateParam]);

  const poll = useCallback(
    async (isRefresh = false) => {
      if (!tranId) {
        setPhase("invalid");
        return;
      }
      if (isRefresh) setRefreshing(true);
      else if (pollsRef.current === 0) setPhase("loading");

      try {
        const p = await api<PaymentResultData>(`/api/payments/tran/${encodeURIComponent(tranId)}`);
        setError(null);
        const result = applyPayment(p);
        if (result === "pending" && p.status === "PENDING" && pollsRef.current < POLL_LIMIT) {
          pollsRef.current += 1;
          setPolling(true);
          timerRef.current = setTimeout(() => void poll(false), POLL_INTERVAL_MS);
        } else {
          setPolling(false);
        }
      } catch (err) {
        setPolling(false);
        if (err instanceof ApiError && err.status === 404) {
          setPhase("invalid");
          setError("We couldn't find a payment with this transaction ID under your account.");
        } else {
          setPhase((prev) => (prev === "loading" ? "error" : prev));
          setError(getErrorMessage(err));
        }
      } finally {
        setRefreshing(false);
      }
    },
    [tranId, applyPayment]
  );

  useEffect(() => {
    pollsRef.current = 0;
    void poll(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [poll]);

  const retryPoll = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    pollsRef.current = 0;
    void poll(true);
  };

  const requestId = payment ? (typeof payment.request === "object" && payment.request ? payment.request._id : "") : "";

  // ── Render ─────────────────────────────────────────────────
  const tones: Record<string, { ring: string; iconWrap: string; icon: React.ReactNode; title: string; sub: string }> = {
    success: {
      ring: "border-emerald-100 bg-emerald-50/40",
      iconWrap: "bg-emerald-100 text-emerald-700",
      icon: <CheckCircle2 className="h-8 w-8" />,
      title: "Payment successful!",
      sub: "Your payment has been verified and your request is marked as paid.",
    },
    failed: {
      ring: "border-red-100 bg-red-50/40",
      iconWrap: "bg-red-100 text-red-600",
      icon: <AlertCircle className="h-8 w-8" />,
      title: "Payment failed",
      sub: "The payment was not completed. You can safely try again from your request page.",
    },
    cancelled: {
      ring: "border-stone-200 bg-stone-50",
      iconWrap: "bg-stone-200 text-stone-600",
      icon: <Ban className="h-8 w-8" />,
      title: "Payment cancelled",
      sub: "This payment attempt was cancelled or replaced. No money was taken for this attempt.",
    },
    pending: {
      ring: "border-amber-100 bg-amber-50/40",
      iconWrap: "bg-amber-100 text-amber-700",
      icon: <Hourglass className="h-8 w-8" />,
      title: "Payment pending",
      sub: "We haven't received final confirmation from the gateway yet. This page checks again automatically.",
    },
    invalid: {
      ring: "border-line bg-cream/50",
      iconWrap: "bg-sand text-muted",
      icon: <AlertCircle className="h-8 w-8" />,
      title: "Payment not found",
      sub: "This payment link is incomplete or doesn't belong to your account.",
    },
    error: {
      ring: "border-red-100 bg-red-50/40",
      iconWrap: "bg-red-100 text-red-600",
      icon: <AlertCircle className="h-8 w-8" />,
      title: "Couldn't check payment status",
      sub: "There was a problem contacting the server. Please try again.",
    },
  };

  const tone = tones[phase] || tones.pending;
  const requestNumber = payment?.requestNumber || (typeof payment?.request === "object" && payment?.request ? payment.request.requestNumber : "");
  const linkedRequest = typeof payment?.request === "object" && payment?.request ? payment.request : null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/dashboard/payments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to payments
      </Link>

      {phase === "loading" ? (
        <div className="surface-card p-8 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-[#0F6B46]">
            <Spinner className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-ink">Verifying your payment…</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            We&apos;re checking the latest status of transaction <span className="font-mono font-semibold text-ink">{tranId || "—"}</span> with
            our server. Please don&apos;t close this page.
          </p>
          <div className="mx-auto mt-6 max-w-sm space-y-3">
            <div className="skeleton-shimmer h-4 w-full rounded-lg" />
            <div className="skeleton-shimmer h-4 w-3/4 rounded-lg" />
          </div>
        </div>
      ) : (
        <div className={`surface-card overflow-hidden border ${tone.ring}`}>
          <div className="px-6 pb-7 pt-8 text-center sm:px-10">
            <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${tone.iconWrap}`}>{tone.icon}</div>
            <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-[1.8rem]">{tone.title}</h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{tone.sub}</p>

            {phase === "pending" && polling ? (
              <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                <Spinner className="h-3 w-3" /> Checking again automatically…
              </p>
            ) : null}

            {payment ? (
              <div className="mt-6 inline-flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-4 shadow-sm">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Amount</span>
                <span className="mt-1 font-display text-3xl font-bold text-ink">{formatTaka(payment.amount)}</span>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                  <PaymentRecordBadge status={payment.status} />
                  <span className="text-[11px] text-muted">{payment.currency || "BDT"}</span>
                </div>
              </div>
            ) : null}

            {error ? (
              <div role="alert" className="mx-auto mt-5 max-w-md rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-xs font-medium text-red-700">
                {error}
              </div>
            ) : null}
          </div>

          {payment ? (
            <div className="border-t border-line bg-white/70 px-6 py-5 sm:px-10">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Transaction ID</dt>
                  <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">{payment.transactionId}</dd>
                </div>
                <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Request number</dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-ink">{requestNumber || "—"}</dd>
                </div>
                <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Payment method</dt>
                  <dd className="mt-1 text-ink">{payment.method || "—"}</dd>
                </div>
                <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    {payment.status === "PAID" ? "Paid at" : "Initiated at"}
                  </dt>
                  <dd className="mt-1 text-xs text-ink">{formatDateTime(payment.paidAt || payment.createdAt)}</dd>
                </div>
              </dl>

              {payment.failureReason && payment.status !== "PAID" ? (
                <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700">
                  <span className="font-semibold">Gateway message:</span> {payment.failureReason}
                </div>
              ) : null}

              {linkedRequest ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-cream/60 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-muted">Request status:</span>
                    {linkedRequest.status ? <RequestStatusBadge status={linkedRequest.status} /> : null}
                    {linkedRequest.paymentStatus ? <PaymentStatusBadge status={linkedRequest.paymentStatus} /> : null}
                  </div>
                  <span className="text-xs text-muted">
                    Final fee: <span className="font-semibold text-ink">{formatTaka(linkedRequest.finalFee ?? payment.amount)}</span>
                  </span>
                </div>
              ) : null}

              {phase === "success" ? (
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  Your payment was verified with the gateway on our server. The assigned operator will now process every item for recycling —
                  you&apos;ll be notified as soon as it&apos;s complete.
                </p>
              ) : null}

              {phase === "failed" || phase === "cancelled" ? (
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
                  <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  No verified payment was recorded for this attempt. Open your request to start a fresh payment — you will never be charged
                  twice for the same request.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-2.5 border-t border-line bg-white px-6 py-5 sm:flex-row sm:px-10">
            {requestId ? (
              <Link href={`/dashboard/requests/${requestId}`} className="btn btn-primary h-11 min-h-0 flex-1 gap-2 rounded-full text-sm shadow-none">
                {phase === "success" ? "View request & recycling" : phase === "pending" ? "View request" : "Back to request"} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
            {(phase === "failed" || phase === "cancelled" || phase === "pending" || phase === "error") && tranId ? (
              <button
                type="button"
                onClick={retryPoll}
                disabled={refreshing || polling}
                className="btn h-11 min-h-0 flex-1 gap-2 rounded-full border border-line bg-white text-sm text-ink shadow-none hover:bg-cream disabled:opacity-60"
              >
                {refreshing ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
                {refreshing ? "Checking…" : "Check status again"}
              </button>
            ) : null}
            <Link href="/dashboard/payments" className="btn h-11 min-h-0 flex-1 gap-2 rounded-full border border-line bg-white text-sm text-ink shadow-none hover:bg-cream">
              <CreditCard className="h-4 w-4" /> Payment history
            </Link>
          </div>
        </div>
      )}

      {phase === "pending" && !polling ? (
        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
          <Clock className="h-3.5 w-3.5" /> Gateway callbacks can take a moment. If you completed the payment, check again in a few seconds.
        </p>
      ) : null}
    </div>
  );
}
