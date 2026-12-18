"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Hourglass,
  ImagePlus,
  Info,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  Recycle,
  Scale,
  ShieldCheck,
  Trash2,
  Truck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { PaymentStatusBadge, Pill, RequestStatusBadge } from "@/components/ui/Badges";
import { ItemsTable, RecyclingItemsTable, StatusTimeline } from "@/components/shared/RequestParts";
import { api, getErrorMessage } from "@/lib/api";
import { TIME_SLOTS } from "@/lib/constants";
import { uploadImage, validateImageFile } from "@/lib/upload";
import type { CollectionRequest } from "@/lib/types";
import {
  cn,
  formatDate,
  formatDateTime,
  formatTaka,
  formatWeight,
  personOf,
  refName,
  toDateInput,
  todayInput,
} from "@/lib/utils";

export default function OperatorRequestClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const confirm = useConfirm();

  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Schedule form
  const [schedDate, setSchedDate] = useState("");
  const [schedSlot, setSchedSlot] = useState("");
  const [schedNote, setSchedNote] = useState("");
  const [schedError, setSchedError] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState(false);

  // Collect modal
  const [collectOpen, setCollectOpen] = useState(false);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [collectDate, setCollectDate] = useState("");
  const [collectNotes, setCollectNotes] = useState("");
  const [proofImage, setProofImage] = useState("");
  const [proofPublicId, setProofPublicId] = useState("");
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState("");
  const [collectErrors, setCollectErrors] = useState<Record<string, string>>({});
  const [collectSubmitError, setCollectSubmitError] = useState<string | null>(null);
  const [collecting, setCollecting] = useState(false);

  // Confirm fee
  const [confirmingFee, setConfirmingFee] = useState(false);

  const today = todayInput();

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setNotFound(false);
      const data = await api<CollectionRequest>(`/api/operator/requests/${id}`);
      setRequest(data);
      // Pre-fill the schedule form with the existing schedule or the customer's preference
      if (data.schedule?.date) {
        setSchedDate(toDateInput(data.schedule.date));
      } else if (data.pickup?.preferredDate) {
        const iso = toDateInput(data.pickup.preferredDate);
        setSchedDate(iso && iso >= today ? iso : "");
      }
      setSchedSlot(data.schedule?.timeSlot || data.pickup?.preferredTimeSlot || "");
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes("not found")) setNotFound(true);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id, today]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCollect = () => {
    if (!request) return;
    const initial: Record<string, string> = {};
    for (const it of request.items || []) initial[it._id] = "";
    setWeights(initial);
    setCollectDate(todayInput());
    setCollectNotes("");
    setProofImage("");
    setProofPublicId("");
    setProofError("");
    setCollectErrors({});
    setCollectSubmitError(null);
    setCollectOpen(true);
  };

  const submitSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scheduling) return;
    const errs: Record<string, string> = {};
    if (!schedDate) errs.date = "Please choose a pickup date.";
    else if (schedDate < today) errs.date = "Pickup date cannot be in the past.";
    if (!schedSlot) errs.slot = "Please choose a time slot.";
    setSchedError(Object.values(errs)[0] || null);
    if (Object.keys(errs).length > 0) return;

    setScheduling(true);
    try {
      await api(`/api/operator/requests/${id}/schedule`, {
        method: "PATCH",
        body: { date: schedDate, timeSlot: schedSlot, note: schedNote.trim() },
      });
      toast.success(request?.status === "SCHEDULED" ? "Pickup schedule updated" : "Pickup scheduled — the customer has been notified");
      setSchedNote("");
      await load();
    } catch (err) {
      const msg = getErrorMessage(err);
      setSchedError(msg);
      toast.error(msg);
    } finally {
      setScheduling(false);
    }
  };

  const onProofPick = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setProofError(problem);
      toast.error(problem);
      return;
    }
    setProofError("");
    setProofUploading(true);
    try {
      const uploaded = await uploadImage(file, "proof");
      setProofImage(uploaded.url);
      setProofPublicId(uploaded.publicId);
      toast.success("Collection proof uploaded");
    } catch (err) {
      const msg = getErrorMessage(err);
      setProofError(msg);
      toast.error(msg);
    } finally {
      setProofUploading(false);
    }
  };

  const copyEstimated = () => {
    if (!request) return;
    const next: Record<string, string> = {};
    for (const it of request.items || []) next[it._id] = String(it.estimatedWeight);
    setWeights(next);
    setCollectErrors({});
  };

  const previewFinalFee = useMemo(() => {
    if (!request) return 0;
    return (request.items || []).reduce((sum, it) => {
      const w = Number(weights[it._id]);
      if (!Number.isFinite(w) || w <= 0) return sum;
      return sum + w * Number(it.unitPrice || 0);
    }, 0);
  }, [request, weights]);

  const allWeightsEntered = useMemo(() => {
    if (!request) return false;
    return (request.items || []).every((it) => {
      const w = Number(weights[it._id]);
      return Boolean(weights[it._id]?.trim()) && Number.isFinite(w) && w > 0;
    });
  }, [request, weights]);

  const submitCollect = async () => {
    if (!request || collecting) return;
    const errs: Record<string, string> = {};
    for (const it of request.items || []) {
      const raw = (weights[it._id] ?? "").trim();
      const w = Number(raw);
      if (!raw || !Number.isFinite(w) || w <= 0) {
        errs[it._id] = `Enter an actual weight greater than 0 for ${it.categoryName}.`;
      } else if (w > 10000) {
        errs[it._id] = "Weight looks too large (max 10,000 kg).";
      }
    }
    if (!collectDate) errs._date = "Please choose the collection date.";
    else if (collectDate > today) errs._date = "Collection date cannot be in the future.";
    if (collectNotes.trim().length > 1000) errs._notes = "Notes must be 1,000 characters or fewer.";
    if (proofUploading) errs._proof = "Please wait for the proof photo to finish uploading.";
    setCollectErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCollecting(true);
    setCollectSubmitError(null);
    try {
      await api(`/api/operator/requests/${id}/collect`, {
        method: "POST",
        body: {
          items: (request.items || []).map((it) => ({ itemId: it._id, actualWeight: Number(weights[it._id]) })),
          collectionDate: collectDate,
          notes: collectNotes.trim(),
          proofImage: proofImage || "",
        },
      });
      toast.success("Collection recorded — the final fee has been calculated from the saved prices");
      setCollectOpen(false);
      await load();
    } catch (err) {
      const msg = getErrorMessage(err);
      setCollectSubmitError(msg);
      toast.error(msg);
    } finally {
      setCollecting(false);
    }
  };

  const confirmFinalFee = async () => {
    if (!request || confirmingFee) return;
    const fee = Number(request.finalFee ?? 0);
    const ok = await confirm({
      title: "Confirm and send the final fee?",
      description: `The customer will be asked to pay ${formatTaka(fee)} for request ${request.requestNumber}. The request moves to Awaiting Payment and you can no longer edit the collected weights.`,
      confirmLabel: "Confirm final fee",
      tone: "default",
    });
    if (!ok) return;
    setConfirmingFee(true);
    try {
      await api(`/api/operator/requests/${id}/confirm-fee`, { method: "POST" });
      toast.success("Final fee confirmed — the customer has been notified to pay");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmingFee(false);
    }
  };

  if (loading && !request) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-36" />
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
        <Link href="/operator/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to assigned requests
        </Link>
        <div className="surface-card">
          {notFound ? (
            <ErrorState
              title="Request not found"
              message="This request doesn't exist or isn't assigned to you. Operators can only access their own assigned requests."
              onRetry={() => void load()}
            />
          ) : (
            <ErrorState title="Couldn't load this request" message={error || "Please try again."} onRetry={() => void load()} />
          )}
        </div>
      </div>
    );
  }

  const customer = personOf(request.customer);
  const items = request.items || [];
  const estimatedWeight = items.reduce((s, it) => s + Number(it.estimatedWeight || 0), 0);
  const actualWeight = items.reduce((s, it) => s + Number(it.actualWeight ?? 0), 0);
  const hasActual = items.some((it) => typeof it.actualWeight === "number");
  const canSchedule = request.status === "APPROVED" || request.status === "SCHEDULED";
  const canCollect = request.status === "SCHEDULED";
  const canConfirmFee = request.status === "COLLECTED";
  const canRecycle = request.status === "PAID" || request.status === "COMPLETED";
  const finalFee = Number(request.finalFee ?? 0);

  return (
    <div className="space-y-6">
      <Link href="/operator/requests" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to assigned requests
      </Link>

      {/* Header */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-bold tracking-tight text-ink sm:text-2xl">{request.requestNumber}</h1>
              <RequestStatusBadge status={request.status} />
              <PaymentStatusBadge status={request.paymentStatus} />
            </div>
            <p className="mt-2 text-xs text-muted">
              Assigned {formatDateTime(request.createdAt)} · {items.length} {items.length === 1 ? "category" : "categories"} ·{" "}
              {refName(request.pickup?.areaName, "—")}
              {request.pickup?.city ? `, ${request.pickup.city}` : ""}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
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
                <p className="text-[11px] font-medium text-muted">{typeof request.finalFee === "number" ? "Final fee" : "Estimated fee"}</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">
                  {typeof request.finalFee === "number" ? formatTaka(request.finalFee) : formatTaka(request.estimatedFee)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
            {canCollect ? (
              <button
                type="button"
                onClick={openCollect}
                className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15"
              >
                <Scale className="h-4 w-4" /> Record collection
              </button>
            ) : null}
            {canRecycle ? (
              <Link
                href={`/operator/recycling/${request._id}`}
                className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15"
              >
                <Recycle className="h-4 w-4" /> {request.status === "COMPLETED" ? "View recycling" : "Process recycling"}
              </Link>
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

        {/* Banners */}
        {request.status === "AWAITING_PAYMENT" ? (
          <div className="flex items-start gap-2.5 border-t border-orange-100 bg-orange-50/70 px-5 py-3.5 text-xs leading-relaxed text-orange-900 sm:px-6">
            <Hourglass className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Final fee <span className="font-semibold">{formatTaka(finalFee)}</span> has been sent to the customer. Once their payment is
              verified, this request becomes <span className="font-semibold">Paid</span> and you can process the recycling.
            </span>
          </div>
        ) : null}
        {request.status === "PAID" ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Payment verified. Split every collected item into recyclable and non-recyclable weights, choose a recycling center, and mark
              each item as processed.
            </span>
          </div>
        ) : null}
        {request.status === "REJECTED" ? (
          <div className="flex items-start gap-2.5 border-t border-red-100 bg-red-50/70 px-5 py-3.5 text-xs leading-relaxed text-red-800 sm:px-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>This request was rejected by the administrator{request.rejectionReason ? `: ${request.rejectionReason}` : "."}</span>
          </div>
        ) : null}
        {request.status === "CANCELLED" ? (
          <div className="flex items-start gap-2.5 border-t border-stone-200 bg-stone-50 px-5 py-3.5 text-xs leading-relaxed text-stone-700 sm:px-6">
            <Ban className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This request was cancelled{request.cancellation?.by ? ` by the ${request.cancellation.by}` : ""}
              {request.cancellation?.reason ? ` — ${request.cancellation.reason}` : "."}
            </span>
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          {/* Workflow: schedule */}
          {canSchedule ? (
            <section className="surface-card p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#C9F26B]/45 text-[#0C2B22]">
                  <CalendarDays className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    {request.status === "APPROVED" ? "Step 1 · Confirm pickup schedule" : "Pickup schedule"}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {request.status === "APPROVED"
                      ? "Choose a date and time slot for the pickup. The customer is notified as soon as you confirm."
                      : "The pickup is scheduled. You can update the date or slot if the customer asks to reschedule."}
                  </p>
                </div>
              </div>

              {request.status === "SCHEDULED" && request.schedule?.date ? (
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold text-ink">
                    <Truck className="h-4 w-4 text-[#0F6B46]" /> {formatDate(request.schedule.date)}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs text-muted">
                    <Clock className="h-3.5 w-3.5" /> {request.schedule.timeSlot}
                  </span>
                  {request.schedule.confirmedAt ? (
                    <span className="text-[11px] text-muted">Confirmed {formatDateTime(request.schedule.confirmedAt)}</span>
                  ) : null}
                </div>
              ) : null}

              <form onSubmit={submitSchedule} className="mt-4 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="label-text-sm">Pickup date</span>
                    <input
                      type="date"
                      min={today}
                      value={schedDate}
                      onChange={(e) => {
                        setSchedDate(e.target.value);
                        setSchedError(null);
                      }}
                      className={cn(
                        "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                        schedError && !schedDate ? "border-red-300" : "border-line"
                      )}
                    />
                    <span className="mt-1 block text-[11px] text-muted">
                      Customer preference: {formatDate(request.pickup?.preferredDate)} · {request.pickup?.preferredTimeSlot || "—"}
                    </span>
                  </label>
                  <label className="block">
                    <span className="label-text-sm">Time slot</span>
                    <select
                      value={schedSlot}
                      onChange={(e) => {
                        setSchedSlot(e.target.value);
                        setSchedError(null);
                      }}
                      className={cn(
                        "select mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                        schedError && !schedSlot ? "border-red-300" : "border-line"
                      )}
                    >
                      <option value="">Select a time slot…</option>
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className="label-text-sm">
                    Note <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <input
                    type="text"
                    value={schedNote}
                    onChange={(e) => setSchedNote(e.target.value)}
                    maxLength={300}
                    placeholder="e.g. Our team will arrive around 10 AM"
                    className="input mt-1.5 h-11 w-full rounded-xl border-line bg-white text-sm outline-none transition focus:border-[#0F6B46]"
                  />
                </label>
                {schedError ? (
                  <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" /> {schedError}
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={scheduling}
                    className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-none disabled:opacity-60"
                  >
                    {scheduling ? <Spinner className="h-4 w-4" /> : <CalendarDays className="h-4 w-4" />}
                    {scheduling ? "Saving…" : request.status === "SCHEDULED" ? "Update schedule" : "Confirm schedule"}
                  </button>
                  {canCollect ? (
                    <span className="text-[11px] text-muted">Once the schedule is confirmed you can record the collection.</span>
                  ) : null}
                </div>
              </form>
            </section>
          ) : null}

          {/* Workflow: collect (scheduled) */}
          {canCollect ? (
            <section className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                  <Scale className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Step 2 · Collect and weigh the waste</h2>
                  <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted">
                    When you arrive at the pickup, weigh every category and enter the actual weights. The final fee is calculated from the
                    prices saved with the request — you cannot change prices.
                  </p>
                </div>
              </div>
              <button type="button" onClick={openCollect} className="btn btn-primary h-11 min-h-0 shrink-0 gap-2 rounded-full px-6 text-sm shadow-none">
                <Scale className="h-4 w-4" /> Record collection
              </button>
            </section>
          ) : null}

          {/* Workflow: confirm fee (collected) */}
          {canConfirmFee ? (
            <section className="surface-card overflow-hidden">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">Step 3 · Confirm the final fee</h2>
                    <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted">
                      The waste has been collected and weighed. Calculated from the saved price per kg of each item:{" "}
                      <span className="font-semibold text-ink">{formatTaka(finalFee)}</span>. Confirming sends the request to the customer
                      for online payment.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void confirmFinalFee()}
                  disabled={confirmingFee || finalFee <= 0}
                  className="btn btn-primary h-11 min-h-0 shrink-0 gap-2 rounded-full px-6 text-sm shadow-none disabled:opacity-50"
                >
                  {confirmingFee ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  {confirmingFee ? "Confirming…" : "Confirm final fee"}
                </button>
              </div>
              {finalFee <= 0 ? (
                <p className="border-t border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700 sm:px-6">
                  The calculated final fee is ৳0.00, so it cannot be sent for online payment. Contact the administrator to review the saved
                  category prices.
                </p>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line bg-cream/40 px-5 py-3 text-xs text-muted sm:px-6">
                <span>
                  Collected weight: <span className="font-semibold text-ink">{formatWeight(actualWeight, 2)}</span>
                </span>
                {request.collection?.date || request.collection?.collectedAt ? (
                  <span>
                    Collected on: <span className="font-semibold text-ink">{formatDate(request.collection.date || request.collection.collectedAt)}</span>
                  </span>
                ) : null}
                {request.collection?.proofImage ? (
                  <a href={request.collection.proofImage} target="_blank" rel="noreferrer" className="font-semibold text-[#0F6B46] hover:underline">
                    View proof photo
                  </a>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Items */}
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Waste items</h2>
                <p className="text-xs text-muted">Saved prices are locked at submission and used for the final fee.</p>
              </div>
              {hasActual ? (
                <Pill tone="bg-emerald-50 text-emerald-700 ring-emerald-200">Actual weight recorded</Pill>
              ) : (
                <Pill tone="bg-amber-50 text-amber-800 ring-amber-200">Awaiting weighing</Pill>
              )}
            </div>
            <ItemsTable items={items} />
          </section>

          {/* Recycling summary */}
          {canRecycle ? (
            <section className="surface-card p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">Recycling &amp; processing</h2>
                  <p className="text-xs text-muted">Recyclable and non-recyclable split for each collected item.</p>
                </div>
                <Link
                  href={`/operator/recycling/${request._id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                >
                  <Recycle className="h-3.5 w-3.5" /> {request.status === "COMPLETED" ? "View recycling record" : "Open recycling form"}
                </Link>
              </div>
              <RecyclingItemsTable items={items} />
            </section>
          ) : null}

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
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Notes</dt>
                      <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.collection.notes}</dd>
                    </div>
                  </div>
                ) : null}
              </dl>
              {request.collection.proofImage ? (
                <a href={request.collection.proofImage} target="_blank" rel="noreferrer" className="group mt-4 block overflow-hidden rounded-2xl border border-line bg-cream">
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
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Customer</h2>
            {customer ? (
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
                  <p className="text-[11px] text-muted">Customer</p>
                </div>
              </div>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <UserRound className="h-4 w-4" /> Customer details unavailable.
              </p>
            )}
            {customer ? (
              <div className="mt-4 space-y-2 text-xs">
                {customer.phoneNumber ? (
                  <a href={`tel:${customer.phoneNumber}`} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40">
                    <Phone className="h-3.5 w-3.5 text-[#0F6B46]" /> {customer.phoneNumber}
                  </a>
                ) : null}
                {customer.email ? (
                  <a href={`mailto:${customer.email}`} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/40">
                    <Mail className="h-3.5 w-3.5 text-[#0F6B46]" /> <span className="truncate">{customer.email}</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Pickup */}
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
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Customer&apos;s preferred schedule</dt>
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
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Customer instructions</dt>
                    <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.pickup.instructions}</dd>
                  </div>
                </div>
              ) : null}
            </dl>
          </section>

          {/* Timeline */}
          <section className="surface-card p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-ink">Status timeline</h2>
            <p className="mb-4 text-xs text-muted">Every status change on this request, newest last.</p>
            <StatusTimeline history={request.statusHistory} />
          </section>
        </div>
      </div>

      {/* Collect modal */}
      <Modal
        open={collectOpen}
        onClose={() => {
          if (!collecting) setCollectOpen(false);
        }}
        title="Record collection & actual weights"
        description={`Request ${request.requestNumber} · ${items.length} ${items.length === 1 ? "item" : "items"}`}
        size="lg"
        hideClose={collecting}
        footer={
          <>
            <button type="button" onClick={() => setCollectOpen(false)} disabled={collecting} className="btn btn-ghost rounded-full">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submitCollect()}
              disabled={collecting || proofUploading}
              className="btn btn-primary gap-2 rounded-full px-5 shadow-none disabled:opacity-60"
            >
              {collecting ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              {collecting ? "Recording…" : "Save collection"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-[#2c4a3d]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
            <span>
              Enter the actual weight for every item. The final fee is recalculated from the <span className="font-semibold">saved price per kg</span>{" "}
              of each item — prices cannot be changed by operators.
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-ink">Actual weights</h3>
              <button type="button" onClick={copyEstimated} className="text-[11px] font-semibold text-[#0F6B46] hover:underline">
                Copy estimated weights
              </button>
            </div>
            {items.map((it) => {
              const err = collectErrors[it._id];
              const w = Number(weights[it._id]);
              const line = Number.isFinite(w) && w > 0 ? w * Number(it.unitPrice || 0) : 0;
              return (
                <div key={it._id} className={cn("rounded-2xl border p-3.5 sm:p-4", err ? "border-red-300 bg-red-50/40" : "border-line bg-cream/30")}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      {it.image ? (
                        <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#EEF3E4] ring-1 ring-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.image} alt="" className="h-full w-full object-cover" />
                        </span>
                      ) : null}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">{it.categoryName}</p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          Estimated {formatWeight(it.estimatedWeight)} · saved price {formatTaka(it.unitPrice)} / kg
                        </p>
                      </div>
                    </div>
                    <label className="block w-full sm:w-[170px]">
                      <span className="sr-only">Actual weight in kg for {it.categoryName}</span>
                      <span className="relative block">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          step="0.01"
                          value={weights[it._id] ?? ""}
                          onChange={(e) => {
                            setWeights((prev) => ({ ...prev, [it._id]: e.target.value }));
                            setCollectErrors((prev) => {
                              if (!prev[it._id]) return prev;
                              const next = { ...prev };
                              delete next[it._id];
                              return next;
                            });
                          }}
                          placeholder="Actual kg"
                          className={cn(
                            "input h-11 w-full rounded-xl bg-white pr-9 text-sm outline-none transition focus:border-[#0F6B46]",
                            err ? "border-red-300" : "border-line"
                          )}
                          aria-invalid={Boolean(err)}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">kg</span>
                      </span>
                    </label>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className={err ? "font-medium text-red-600" : "text-muted"}>{err || `Line total from saved price`}</span>
                    <span className="font-semibold tabular-nums text-ink">{line > 0 ? formatTaka(line) : "—"}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest px-4 py-3.5 text-white">
            <div>
              <p className="text-[11px] font-medium text-white/60">Final fee preview</p>
              <p className="mt-0.5 text-[11px] text-white/70">
                {allWeightsEntered ? "All weights entered — recalculated from saved prices" : "Enter all actual weights to complete the preview"}
              </p>
            </div>
            <p className="font-display text-xl font-bold text-[#C9F26B]">{formatTaka(previewFinalFee)}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label-text-sm">Collection date</span>
              <input
                type="date"
                max={today}
                value={collectDate}
                onChange={(e) => setCollectDate(e.target.value)}
                className={cn(
                  "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                  collectErrors._date ? "border-red-300" : "border-line"
                )}
              />
              {collectErrors._date ? <span className="mt-1 block text-[11px] font-medium text-red-600">{collectErrors._date}</span> : null}
            </label>

            <div>
              <span className="label-text-sm">
                Proof photo <span className="font-normal text-muted">(optional)</span>
              </span>
              {proofImage ? (
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-line bg-white p-2">
                  <a href={proofImage} target="_blank" rel="noreferrer" className="block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={proofImage} alt="Collection proof preview" className="h-full w-full object-cover" />
                  </a>
                  <div className="min-w-0 flex-1 text-[11px]">
                    <p className="font-semibold text-[#0F6B46]">Proof added</p>
                    <button
                      type="button"
                      onClick={() => {
                        setProofImage("");
                        setProofPublicId("");
                      }}
                      className="mt-0.5 inline-flex items-center gap-1 text-muted hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </div>
                  <span className="sr-only">{proofPublicId}</span>
                </div>
              ) : (
                <label
                  className={cn(
                    "mt-1.5 flex h-[62px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-white px-3 text-xs font-medium transition hover:border-[#0F6B46] hover:bg-emerald-50/40",
                    proofUploading ? "pointer-events-none border-line text-muted" : "border-line text-[#3b4a43]"
                  )}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={proofUploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      void onProofPick(f);
                    }}
                  />
                  {proofUploading ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin text-[#0F6B46]" /> Uploading proof…
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-4 w-4 text-[#0F6B46]" /> Add proof photo (JPG, PNG, WebP · max 5 MB)
                    </>
                  )}
                </label>
              )}
              {proofError ? <span className="mt-1 block text-[11px] font-medium text-red-600">{proofError}</span> : null}
              {collectErrors._proof ? <span className="mt-1 block text-[11px] font-medium text-red-600">{collectErrors._proof}</span> : null}
            </div>
          </div>

          <label className="block">
            <span className="label-text-sm">
              Collection notes <span className="font-normal text-muted">(optional)</span>
            </span>
            <textarea
              value={collectNotes}
              onChange={(e) => setCollectNotes(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Any notes about the condition of the waste, sorting, or the pickup."
              className={cn(
                "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                collectErrors._notes ? "border-red-300" : "border-line"
              )}
            />
            <span className="mt-1 block text-right text-[11px] text-muted">{collectNotes.length}/1000</span>
          </label>

          {collectSubmitError ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {collectSubmitError}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
