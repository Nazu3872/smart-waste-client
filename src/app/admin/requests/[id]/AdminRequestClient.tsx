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
  FileText,
  Mail,
  MapPin,
  Phone,
  Recycle,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  Truck,
  UserCheck,
  UserRound,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import {
  PaymentStatusBadge,
  Pill,
  RecyclingBadge,
  RequestStatusBadge,
} from "@/components/ui/Badges";
import {
  ItemsTable,
  PaymentsMiniTable,
  RecyclingItemsTable,
  StatusTimeline,
} from "@/components/shared/RequestParts";
import { api, apiEnvelope, getErrorMessage } from "@/lib/api";
import { PRE_COLLECTION } from "@/lib/constants";
import type { AdminRequestDetailData, Option } from "@/lib/types";
import {
  cn,
  formatDate,
  formatDateTime,
  formatTaka,
  formatWeight,
  personOf,
  refName,
} from "@/lib/utils";

type ReasonModalKind = "reject" | "cancel" | null;

export default function AdminRequestClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const confirm = useConfirm();

  const [data, setData] = useState<AdminRequestDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [operators, setOperators] = useState<Option[]>([]);
  const [operatorsError, setOperatorsError] = useState<string | null>(null);

  // Assign / reassign modal
  const [assignMode, setAssignMode] = useState<"approve" | "reassign" | null>(null);
  const [assignOperatorId, setAssignOperatorId] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [assignError, setAssignError] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  // Reject / cancel modal
  const [reasonKind, setReasonKind] = useState<ReasonModalKind>(null);
  const [reasonText, setReasonText] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [reasonSaving, setReasonSaving] = useState(false);

  // Delete
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      try {
        if (silent) setRefreshing(true);
        else setLoading(true);
        setError(null);
        setNotFound(false);
        const res = await api<AdminRequestDetailData>(`/api/admin/requests/${id}`);
        setData(res);
      } catch (err) {
        const msg = getErrorMessage(err);
        if (msg.toLowerCase().includes("not found")) setNotFound(true);
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  const loadOperators = useCallback(async () => {
    try {
      setOperatorsError(null);
      const res = await api<Option[]>("/api/admin/operators/options");
      setOperators(res || []);
    } catch (err) {
      setOperatorsError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadOperators();
  }, [loadOperators]);

  const request = data?.request;
  const payments = data?.payments || [];

  const currentOperatorId = request?.assignedOperator ? personOf(request.assignedOperator)?._id || "" : "";
  const currentOperator = request?.assignedOperator ? personOf(request.assignedOperator) : null;
  const customer = request?.customer ? personOf(request.customer) : null;

  const status = request?.status;
  const canApprove = status === "REQUESTED";
  const canReassign = status === "APPROVED" || status === "SCHEDULED";
  const canRejectOrCancel = Boolean(status && PRE_COLLECTION.includes(status));

  const openAssign = (mode: "approve" | "reassign") => {
    setAssignMode(mode);
    setAssignOperatorId("");
    setAssignNote("");
    setAssignError(null);
    if (operators.length === 0) void loadOperators();
  };

  const closeAssign = () => {
    if (assigning) return;
    setAssignMode(null);
  };

  const submitAssign = async () => {
    if (!request || !assignMode || assigning) return;
    if (!assignOperatorId) {
      setAssignError("Please select an operator first.");
      return;
    }
    if (assignMode === "reassign" && assignOperatorId === currentOperatorId) {
      setAssignError("Please choose a different operator than the one currently assigned.");
      return;
    }
    setAssigning(true);
    setAssignError(null);
    try {
      const action = assignMode === "approve" ? "approve" : "reassign";
      await apiEnvelope(`/api/admin/requests/${request._id}/${action}`, {
        method: "POST",
        body: { operatorId: assignOperatorId, note: assignNote.trim() },
      });
      toast.success(
        assignMode === "approve"
          ? "Request approved and assigned — the customer and operator were notified"
          : "Operator reassigned and everyone was notified"
      );
      setAssignMode(null);
      await load(true);
    } catch (err) {
      const msg = getErrorMessage(err);
      setAssignError(msg);
      toast.error(msg);
    } finally {
      setAssigning(false);
    }
  };

  const openReason = (kind: "reject" | "cancel") => {
    setReasonKind(kind);
    setReasonText("");
    setReasonError(null);
  };

  const closeReason = () => {
    if (reasonSaving) return;
    setReasonKind(null);
  };

  const submitReason = async () => {
    if (!request || !reasonKind || reasonSaving) return;
    const text = reasonText.trim();
    if (reasonKind === "reject" && text.length < 3) {
      setReasonError("Please provide a rejection reason (at least 3 characters).");
      return;
    }
    if (text.length > 500) {
      setReasonError("Reason must be 500 characters or fewer.");
      return;
    }
    setReasonSaving(true);
    setReasonError(null);
    try {
      if (reasonKind === "reject") {
        await apiEnvelope(`/api/admin/requests/${request._id}/reject`, {
          method: "POST",
          body: { reason: text },
        });
        toast.success("Request rejected — the customer and operator were notified");
      } else {
        await apiEnvelope(`/api/admin/requests/${request._id}/cancel`, {
          method: "POST",
          body: { reason: text },
        });
        toast.success("Request cancelled — the customer and operator were notified");
      }
      setReasonKind(null);
      await load(true);
    } catch (err) {
      const msg = getErrorMessage(err);
      setReasonError(msg);
      toast.error(msg);
    } finally {
      setReasonSaving(false);
    }
  };

  const removeRequest = async () => {
    if (!request || deleting) return;
    const hasCollection = Boolean(request.collection && (request.collection.collectedAt || request.collection.date));
    const hasPayments = payments.length > 0;
    const ok = await confirm({
      title: `Permanently delete ${request.requestNumber}?`,
      description:
        hasCollection || hasPayments
          ? "This request has collection or payment records, so the server will refuse to delete it. If you need to close it, cancel it instead."
          : "This request has no collection or payment records and will be permanently deleted, along with its status history. This cannot be undone.",
      confirmLabel: "Delete request",
      tone: "danger",
    });
    if (!ok) return;
    setDeleting(true);
    try {
      const res = await apiEnvelope<{ id: string; message: string }>(`/api/admin/requests/${request._id}`, {
        method: "DELETE",
      });
      toast.success(res.data?.message || "Request deleted");
      window.location.href = "/admin/requests";
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-40" />
        <div className="surface-card space-y-3 p-6">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="surface-card space-y-4 p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-48 w-full rounded-xl" />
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
        <Link
          href="/admin/requests"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all requests
        </Link>
        <div className="surface-card">
          {notFound ? (
            <ErrorState
              title="Request not found"
              message="This pickup request doesn't exist or may have been deleted."
              onRetry={() => void load()}
            />
          ) : (
            <ErrorState
              title="Couldn't load this request"
              message={error || "Please try again."}
              onRetry={() => void load()}
            />
          )}
        </div>
      </div>
    );
  }

  const items = request.items || [];
  const estimatedWeight = items.reduce((s, it) => s + Number(it.estimatedWeight || 0), 0);
  const hasActual = items.some((it) => typeof it.actualWeight === "number");
  const actualWeight = items.reduce((s, it) => s + Number(it.actualWeight ?? 0), 0);
  const recyclableWeight = items.reduce(
    (s, it) => s + (it.recycling?.status === "PROCESSED" ? Number(it.recycling.recyclableWeight || 0) : 0),
    0
  );
  const nonRecyclableWeight = items.reduce(
    (s, it) => s + (it.recycling?.status === "PROCESSED" ? Number(it.recycling.nonRecyclableWeight || 0) : 0),
    0
  );
  const finalFee = typeof request.finalFee === "number" ? request.finalFee : null;
  const hasCollectionRecord = Boolean(request.collection && (request.collection.collectedAt || request.collection.date));

  const reassignOptions = operators.filter((o) => o.id !== currentOperatorId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/requests"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all requests
        </Link>
        <button
          type="button"
          onClick={() => void load(true)}
          disabled={refreshing}
          className="btn h-9 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50"
        >
          <RefreshCw className={refreshing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
        </button>
      </div>

      {/* Header */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-bold tracking-tight text-ink sm:text-2xl">{request.requestNumber}</h1>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="mt-2 text-xs text-muted">
              Created {formatDateTime(request.createdAt)}
              {request.updatedAt ? ` · last updated ${formatDateTime(request.updatedAt)}` : ""}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Estimated weight</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">{formatWeight(estimatedWeight, 2)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">{hasActual ? "Actual collected weight" : "Estimated fee"}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {hasActual ? formatWeight(actualWeight, 2) : formatTaka(request.estimatedFee)}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">{finalFee !== null ? "Final fee" : "Estimated fee"}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {finalFee !== null ? formatTaka(finalFee) : formatTaka(request.estimatedFee)}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Recyclable recovered</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#0F6B46]">{formatWeight(recyclableWeight, 2)}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 xl:max-w-[330px] xl:flex-col xl:items-stretch">
            {canApprove ? (
              <button
                type="button"
                onClick={() => openAssign("approve")}
                className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15"
              >
                <UserCheck className="h-4 w-4" /> Approve &amp; assign
              </button>
            ) : null}
            {canReassign ? (
              <button
                type="button"
                onClick={() => openAssign("reassign")}
                className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15"
              >
                <UserCheck className="h-4 w-4" /> Reassign operator
              </button>
            ) : null}
            {canRejectOrCancel ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openReason("reject")}
                  className="btn h-11 min-h-0 flex-1 gap-2 rounded-full border border-red-200 bg-white px-4 text-sm text-red-600 shadow-none hover:bg-red-50"
                >
                  <UserX className="h-4 w-4" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => openReason("cancel")}
                  className="btn h-11 min-h-0 flex-1 gap-2 rounded-full border border-line bg-white px-4 text-sm text-ink shadow-none hover:bg-cream"
                >
                  <Ban className="h-4 w-4" /> Cancel
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => void removeRequest()}
              disabled={deleting}
              className="btn h-11 min-h-0 gap-2 rounded-full border border-red-200 bg-white px-4 text-sm text-red-600 shadow-none hover:bg-red-50 disabled:opacity-50"
            >
              {deleting ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              {deleting ? "Deleting…" : "Delete request"}
            </button>
          </div>
        </div>

        {/* Context banners */}
        {canApprove ? (
          <div className="flex items-start gap-2.5 border-t border-amber-100 bg-amber-50/70 px-5 py-3.5 text-xs leading-relaxed text-amber-900 sm:px-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This request is waiting for review. Approve it and assign an active operator so the operator can confirm a pickup schedule.
            </span>
          </div>
        ) : null}
        {request.status === "REJECTED" ? (
          <div className="flex items-start gap-2.5 border-t border-red-100 bg-red-50/70 px-5 py-3.5 text-xs leading-relaxed text-red-800 sm:px-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Rejected{request.rejectionReason ? `: ${request.rejectionReason}` : "."}</span>
          </div>
        ) : null}
        {request.status === "CANCELLED" ? (
          <div className="flex items-start gap-2.5 border-t border-stone-200 bg-stone-50 px-5 py-3.5 text-xs leading-relaxed text-stone-700 sm:px-6">
            <Ban className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Cancelled{request.cancellation?.by ? ` by the ${request.cancellation.by}` : ""}
              {request.cancellation?.reason ? ` — ${request.cancellation.reason}` : "."}
              {request.cancellation?.at ? ` (${formatDateTime(request.cancellation.at)})` : ""}
            </span>
          </div>
        ) : null}
        {request.status === "AWAITING_PAYMENT" ? (
          <div className="flex items-start gap-2.5 border-t border-orange-100 bg-orange-50/70 px-5 py-3.5 text-xs leading-relaxed text-orange-900 sm:px-6">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Collected and final fee {finalFee !== null ? formatTaka(finalFee) : "—"} confirmed. Waiting for the customer&apos;s payment to be
              verified by the gateway.
            </span>
          </div>
        ) : null}
        {request.status === "PAID" ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Payment verified. The operator can now process the recycling for each collected item.</span>
          </div>
        ) : null}
        {request.status === "COMPLETED" ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Completed — the payment was verified and every collected item has been processed for recycling.</span>
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* Main column */}
        <div className="space-y-6">
          {/* Items */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Waste items</h2>
                <p className="text-xs text-muted">
                  Prices are saved with the request at submission and used to compute the final fee from actual weights.
                </p>
              </div>
              {hasActual ? (
                <Pill tone="bg-emerald-50 text-emerald-700 ring-emerald-200">Actual weight recorded</Pill>
              ) : (
                <Pill tone="bg-amber-50 text-amber-800 ring-amber-200">Awaiting collection</Pill>
              )}
            </div>
            <ItemsTable items={items} />
          </section>

          {/* Schedule & collection */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-ink">Pickup schedule</h2>
                {request.schedule?.date ? (
                  <Pill tone="bg-amber-50 text-amber-800 ring-amber-200">Scheduled</Pill>
                ) : (
                  <Pill tone="bg-stone-100 text-stone-600 ring-stone-200">Not scheduled yet</Pill>
                )}
              </div>
              <dl className="mt-4 space-y-3.5 text-sm">
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Customer&apos;s preferred slot</dt>
                    <dd className="mt-0.5 text-ink">{formatDate(request.pickup?.preferredDate)}</dd>
                    <dd className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                      <Clock className="h-3 w-3" /> {request.pickup?.preferredTimeSlot || "—"}
                    </dd>
                  </div>
                </div>
                {request.schedule?.date ? (
                  <div className="flex items-start gap-3">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Confirmed pickup</dt>
                      <dd className="mt-0.5 font-semibold text-ink">{formatDate(request.schedule.date)}</dd>
                      <dd className="mt-0.5 text-xs text-muted">
                        {request.schedule.timeSlot || "—"}
                        {request.schedule.confirmedAt ? ` · confirmed ${formatDateTime(request.schedule.confirmedAt)}` : ""}
                      </dd>
                    </div>
                  </div>
                ) : null}
                {request.collection?.date || request.collection?.collectedAt ? (
                  <div className="flex items-start gap-3">
                    <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Collected</dt>
                      <dd className="mt-0.5 text-ink">{formatDate(request.collection.date || request.collection.collectedAt)}</dd>
                      {request.collection.notes ? (
                        <dd className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted">{request.collection.notes}</dd>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </dl>
              {request.collection?.proofImage ? (
                <a
                  href={request.collection.proofImage}
                  target="_blank"
                  rel="noreferrer"
                  className="group mt-4 block overflow-hidden rounded-2xl border border-line bg-cream"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={request.collection.proofImage}
                    alt="Collection proof"
                    className="h-40 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="flex items-center justify-between px-3 py-2 text-[11px] font-medium text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0F6B46]" /> Collection proof photo
                    </span>
                    <span>Open full image</span>
                  </span>
                </a>
              ) : null}
            </section>

            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-ink">Recycling &amp; processing</h2>
                <Recycle className="h-4 w-4 text-[#0F6B46]" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-muted">Recyclable</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0F6B46]">{formatWeight(recyclableWeight, 2)}</p>
                </div>
                <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-muted">Non-recyclable</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">{formatWeight(nonRecyclableWeight, 2)}</p>
                </div>
                <div className="rounded-xl border border-line bg-cream/50 px-3 py-2.5">
                  <p className="text-[10px] font-medium text-muted">Processed</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">
                    {items.filter((it) => it.recycling?.status === "PROCESSED").length}/{items.length}
                  </p>
                </div>
              </div>
              {hasActual || request.status === "PAID" || request.status === "COMPLETED" ? (
                <div className="mt-4">
                  <RecyclingItemsTable items={items} />
                </div>
              ) : (
                <p className="mt-4 rounded-xl bg-cream/60 px-3.5 py-3 text-xs leading-relaxed text-muted">
                  Recycling details will appear here once the waste is collected and the customer&apos;s payment is verified.
                </p>
              )}
            </section>
          </div>

          {/* Payments */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Payment attempts</h2>
                <p className="text-xs text-muted">
                  Every online payment attempt for this request. Only gateway-verified payments count as paid.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PaymentStatusBadge status={request.paymentStatus} />
                {finalFee !== null ? <span className="text-sm font-bold tabular-nums text-ink">{formatTaka(finalFee)}</span> : null}
              </div>
            </div>
            <PaymentsMiniTable payments={payments} />
          </section>

          {/* Timeline */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Status timeline</h2>
            <p className="mb-4 text-xs text-muted">Every status change on this request, newest last.</p>
            <StatusTimeline history={request.statusHistory} />
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Customer</h2>
            {customer ? (
              <>
                <div className="mt-4 flex items-center gap-3">
                  {customer.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={customer.image} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-lime-brand">
                      {customer.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{customer.name}</p>
                    <p className="text-[11px] text-muted">Customer account</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  {customer.phoneNumber ? (
                    <a
                      href={`tel:${customer.phoneNumber}`}
                      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#0F6B46]" /> {customer.phoneNumber}
                    </a>
                  ) : null}
                  {customer.email ? (
                    <a
                      href={`mailto:${customer.email}`}
                      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#0F6B46]" /> <span className="truncate">{customer.email}</span>
                    </a>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <UserRound className="h-4 w-4" /> Customer details unavailable.
              </p>
            )}
          </section>

          {/* Operator */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink">Assigned operator</h2>
              {currentOperator ? (
                <Pill tone="bg-emerald-50 text-emerald-700 ring-emerald-200">Assigned</Pill>
              ) : (
                <Pill tone="bg-amber-50 text-amber-800 ring-amber-200">Unassigned</Pill>
              )}
            </div>
            {currentOperator ? (
              <>
                <div className="mt-4 flex items-center gap-3">
                  {currentOperator.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentOperator.image} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-lime-brand">
                      {currentOperator.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{currentOperator.name}</p>
                    <p className="text-[11px] text-muted">Field operator</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  {currentOperator.phoneNumber ? (
                    <a
                      href={`tel:${currentOperator.phoneNumber}`}
                      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#0F6B46]" /> {currentOperator.phoneNumber}
                    </a>
                  ) : null}
                  {currentOperator.email ? (
                    <a
                      href={`mailto:${currentOperator.email}`}
                      className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#0F6B46]" /> <span className="truncate">{currentOperator.email}</span>
                    </a>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted">
                No operator has been assigned yet. Approve the request and choose an active operator to get started.
              </p>
            )}
            {canReassign ? (
              <button
                type="button"
                onClick={() => openAssign("reassign")}
                className="btn mt-4 h-10 min-h-0 w-full gap-2 rounded-full border border-line bg-white text-xs text-ink shadow-none hover:bg-cream"
              >
                <UserCheck className="h-3.5 w-3.5" /> Reassign to another operator
              </button>
            ) : null}
          </section>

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
              {request.pickup?.instructions ? (
                <div className="flex items-start gap-3">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Customer instructions</dt>
                    <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.pickup.instructions}</dd>
                  </div>
                </div>
              ) : null}
            </dl>
          </section>

          {/* Delete rules note */}
          <section className="rounded-2xl border border-line bg-cream/60 p-5 text-xs leading-relaxed text-muted">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-[#0F6B46]" /> Request rules
            </p>
            <ul className="mt-3 space-y-2">
              <li>• Approval, rejection, reassignment and cancellation are only possible before collection.</li>
              <li>• Requests with collection or payment records cannot be deleted{hasCollectionRecord || payments.length > 0 ? " — this one has records." : "."}</li>
              <li>• Operators can only view and work on requests assigned to them.</li>
            </ul>
          </section>
        </div>
      </div>

      {/* Assign / Reassign modal */}
      <Modal
        open={assignMode !== null}
        onClose={closeAssign}
        title={assignMode === "approve" ? "Approve & assign an operator" : "Reassign operator"}
        description={
          assignMode === "approve"
            ? `Approve request ${request.requestNumber} and assign an active operator. The operator will confirm the pickup schedule.`
            : `Change the operator for request ${request.requestNumber}${currentOperator ? ` (currently ${currentOperator.name})` : ""}. Only possible before collection.`
        }
        size="md"
        hideClose={assigning}
        footer={
          <>
            <button type="button" onClick={closeAssign} disabled={assigning} className="btn btn-ghost rounded-full">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submitAssign()}
              disabled={assigning || operators.length === 0}
              className="btn btn-primary gap-2 rounded-full px-5 shadow-none disabled:opacity-60"
            >
              {assigning ? <Spinner className="h-4 w-4" /> : assignMode === "approve" ? <UserCheck className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
              {assigning ? "Saving…" : assignMode === "approve" ? "Approve & assign" : "Reassign operator"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {operatorsError ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> Couldn&apos;t load operators: {operatorsError}
              <button type="button" onClick={() => void loadOperators()} className="ml-auto font-semibold underline">
                Retry
              </button>
            </div>
          ) : null}
          {!operatorsError && operators.length === 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              No active operators are available. Create or activate an operator from the{" "}
              <Link href="/admin/operators" className="font-semibold underline">
                Operators page
              </Link>{" "}
              first.
            </div>
          ) : null}

          <label className="block">
            <span className="label-text-sm">
              Operator <span className="text-red-500">*</span>
            </span>
            <select
              value={assignOperatorId}
              onChange={(e) => {
                setAssignOperatorId(e.target.value);
                setAssignError(null);
              }}
              className="select mt-1.5 h-11 w-full rounded-xl border-line bg-white text-sm outline-none transition focus:border-[#0F6B46]"
            >
              <option value="">Select an active operator…</option>
              {(assignMode === "reassign" ? reassignOptions : operators).map((op) => (
                <option key={op.id} value={op.id}>
                  {op.name}
                  {op.email ? ` — ${op.email}` : ""}
                </option>
              ))}
            </select>
            {assignMode === "reassign" && reassignOptions.length === 0 ? (
              <span className="mt-1 block text-[11px] text-amber-700">
                There is no other active operator to reassign this request to.
              </span>
            ) : null}
            {assignMode === "reassign" ? (
              <span className="mt-1 block text-[11px] text-muted">
                The current operator{currentOperator ? ` (${currentOperator.name})` : ""} is excluded from the list.
              </span>
            ) : (
              <span className="mt-1 block text-[11px] text-muted">Only active operators can be assigned to requests.</span>
            )}
          </label>

          <label className="block">
            <span className="label-text-sm">
              Note <span className="font-normal text-muted">(optional, shown in the status timeline)</span>
            </span>
            <textarea
              value={assignNote}
              onChange={(e) => {
                setAssignNote(e.target.value);
                setAssignError(null);
              }}
              rows={2}
              maxLength={300}
              placeholder={assignMode === "approve" ? "e.g. Customer requested a morning pickup" : "e.g. Previous operator is unavailable"}
              className="textarea mt-1.5 w-full rounded-xl border-line bg-white text-sm outline-none transition focus:border-[#0F6B46]"
            />
            <span className="mt-1 block text-right text-[11px] text-muted">{assignNote.length}/300</span>
          </label>

          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-[#2c4a3d]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
            <span>
              {assignMode === "approve"
                ? "The customer and the assigned operator will both receive an in-app notification."
                : "The new operator, the previous operator (if any) and the customer will receive an in-app notification."}
            </span>
          </div>

          {assignError ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {assignError}
            </div>
          ) : null}
        </div>
      </Modal>

      {/* Reject / Cancel modal */}
      <Modal
        open={reasonKind !== null}
        onClose={closeReason}
        title={reasonKind === "reject" ? `Reject ${request.requestNumber}` : `Cancel ${request.requestNumber}`}
        description={
          reasonKind === "reject"
            ? "Rejecting closes the request before collection. The customer and any assigned operator are notified."
            : "Cancelling closes the request before collection. The customer and any assigned operator are notified."
        }
        size="md"
        hideClose={reasonSaving}
        footer={
          <>
            <button type="button" onClick={closeReason} disabled={reasonSaving} className="btn btn-ghost rounded-full">
              Keep request open
            </button>
            <button
              type="button"
              onClick={() => void submitReason()}
              disabled={reasonSaving}
              className={cn(
                "btn gap-2 rounded-full px-5 shadow-none disabled:opacity-60",
                reasonKind === "reject" ? "btn-primary bg-red-600 hover:bg-red-700" : "btn-primary"
              )}
            >
              {reasonSaving ? <Spinner className="h-4 w-4" /> : reasonKind === "reject" ? <UserX className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
              {reasonSaving ? "Saving…" : reasonKind === "reject" ? "Reject request" : "Cancel request"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="label-text-sm">
              {reasonKind === "reject" ? "Rejection reason" : "Cancellation reason"}{" "}
              {reasonKind === "reject" ? <span className="text-red-500">*</span> : <span className="font-normal text-muted">(optional)</span>}
            </span>
            <textarea
              value={reasonText}
              onChange={(e) => {
                setReasonText(e.target.value);
                setReasonError(null);
              }}
              rows={3}
              maxLength={500}
              placeholder={
                reasonKind === "reject"
                  ? "e.g. Pickup address is outside our current service areas"
                  : "e.g. Customer asked to cancel over the phone"
              }
              className={cn(
                "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                reasonError ? "border-red-300" : "border-line"
              )}
              aria-invalid={Boolean(reasonError)}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {reasonError ? (
                <span className="text-[11px] font-medium text-red-600">{reasonError}</span>
              ) : (
                <span className="text-[11px] text-muted">
                  {reasonKind === "reject" ? "At least 3 characters. The customer sees this reason." : "Shown to the customer in notifications and request details."}
                </span>
              )}
              <span className="text-[11px] text-muted">{reasonText.length}/500</span>
            </div>
          </label>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Pending payment attempts (if any) are marked as cancelled. This action cannot be undone — the request moves to{" "}
              <span className="font-semibold">{reasonKind === "reject" ? "Rejected" : "Cancelled"}</span>.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
