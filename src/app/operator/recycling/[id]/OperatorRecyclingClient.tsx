"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Leaf,
  MapPin,
  Recycle,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { PaymentStatusBadge, Pill, RecyclingBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { api, getErrorMessage } from "@/lib/api";
import type { OperatorRecyclingRequest, RequestItem } from "@/lib/types";
import {
  cn,
  formatDate,
  formatTaka,
  formatWeight,
  personOf,
  refId,
  refName,
} from "@/lib/utils";

interface CenterOption {
  id: string;
  name: string;
  city: string;
}

interface ItemForm {
  recyclableWeight: string;
  nonRecyclableWeight: string;
  recyclingCenterId: string;
  notes: string;
}

const EPS = 0.005;

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function centerIdOf(it: RequestItem): string {
  const rec = it.recycling;
  if (!rec?.recyclingCenter) return "";
  if (typeof rec.recyclingCenter === "string") return rec.recyclingCenter;
  return rec.recyclingCenter._id || "";
}

function initialForms(items: RequestItem[]): Record<string, ItemForm> {
  const out: Record<string, ItemForm> = {};
  for (const it of items) {
    const rec = it.recycling;
    out[it._id] = {
      recyclableWeight: typeof rec?.recyclableWeight === "number" ? String(rec.recyclableWeight) : "",
      nonRecyclableWeight: typeof rec?.nonRecyclableWeight === "number" ? String(rec.nonRecyclableWeight) : "",
      recyclingCenterId: centerIdOf(it),
      notes: rec?.notes || "",
    };
  }
  return out;
}

export default function OperatorRecyclingClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const confirm = useConfirm();

  const [request, setRequest] = useState<OperatorRecyclingRequest | null>(null);
  const [centers, setCenters] = useState<CenterOption[]>([]);
  const [centersError, setCentersError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [forms, setForms] = useState<Record<string, ItemForm>>({});
  const [itemErrors, setItemErrors] = useState<Record<string, Record<string, string>>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const hydrate = useCallback((data: OperatorRecyclingRequest) => {
    setRequest(data);
    setForms(initialForms(data.items || []));
    setItemErrors({});
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setNotFound(false);
      const data = await api<OperatorRecyclingRequest>(`/api/operator/recycling/${id}`);
      hydrate(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes("not found")) setNotFound(true);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [id, hydrate]);

  const loadCenters = useCallback(async () => {
    try {
      setCentersError(null);
      const data = await api<CenterOption[]>("/api/operator/recycling-centers");
      setCenters(data || []);
    } catch (err) {
      setCentersError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
    void loadCenters();
  }, [load, loadCenters]);

  const items = request?.items || [];
  const readOnly = request?.status === "COMPLETED";

  const stats = useMemo(() => {
    const processed = items.filter((it) => it.recycling?.status === "PROCESSED").length;
    const totalActual = items.reduce((s, it) => s + Number(it.actualWeight || 0), 0);
    const recyclable = items.reduce((s, it) => s + (it.recycling?.status === "PROCESSED" ? Number(it.recycling.recyclableWeight || 0) : 0), 0);
    const nonRecyclable = items.reduce(
      (s, it) => s + (it.recycling?.status === "PROCESSED" ? Number(it.recycling.nonRecyclableWeight || 0) : 0),
      0
    );
    return { processed, total: items.length, totalActual, recyclable, nonRecyclable };
  }, [items]);

  const allProcessed = items.length > 0 && items.every((it) => it.recycling?.status === "PROCESSED");

  const updateForm = (itemId: string, patch: Partial<ItemForm>) => {
    setForms((prev) => ({ ...prev, [itemId]: { ...(prev[itemId] || { recyclableWeight: "", nonRecyclableWeight: "", recyclingCenterId: "", notes: "" }), ...patch } }));
    setItemErrors((prev) => {
      if (!prev[itemId]) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  /** Typing a recyclable weight auto-suggests the non-recyclable remainder (editable). */
  const onRecyclableChange = (it: RequestItem, raw: string) => {
    const actual = Number(it.actualWeight || 0);
    const rec = Number(raw);
    const patch: Partial<ItemForm> = { recyclableWeight: raw };
    if (raw.trim() !== "" && Number.isFinite(rec) && rec >= 0 && rec <= actual + EPS) {
      patch.nonRecyclableWeight = String(round2(Math.max(0, actual - rec)));
    }
    updateForm(it._id, patch);
  };

  const validateItem = (it: RequestItem, form: ItemForm, requireComplete: boolean): Record<string, string> => {
    const errs: Record<string, string> = {};
    const actual = Number(it.actualWeight || 0);
    const recRaw = (form.recyclableWeight ?? "").trim();
    const nonRaw = (form.nonRecyclableWeight ?? "").trim();
    const rec = Number(recRaw);
    const non = Number(nonRaw);

    if (requireComplete) {
      if (recRaw === "" || !Number.isFinite(rec) || rec < 0) errs.recyclable = "Enter the recyclable weight (0 or more).";
      else if (rec > actual + EPS) errs.recyclable = `Recyclable weight cannot exceed the actual collected weight (${actual} kg).`;
      if (nonRaw === "" || !Number.isFinite(non) || non < 0) errs.nonRecyclable = "Enter the non-recyclable weight (0 or more).";
      else if (non > actual + EPS) errs.nonRecyclable = `Non-recyclable weight cannot exceed the actual collected weight (${actual} kg).`;
      if (!errs.recyclable && !errs.nonRecyclable && Math.abs(round2(rec + non) - actual) > EPS) {
        errs.sum = `Recyclable (${round2(rec)} kg) + non-recyclable (${round2(non)} kg) must equal the actual weight (${actual} kg). Currently ${round2(rec + non)} kg.`;
      }
    } else {
      // Pending save: nothing is required yet, but any entered weight must be valid.
      if (recRaw !== "" && (!Number.isFinite(rec) || rec < 0)) errs.recyclable = "Recyclable weight cannot be negative.";
      else if (recRaw !== "" && rec > actual + EPS) errs.recyclable = `Recyclable weight cannot exceed the actual collected weight (${actual} kg).`;
      if (nonRaw !== "" && (!Number.isFinite(non) || non < 0)) errs.nonRecyclable = "Non-recyclable weight cannot be negative.";
      else if (nonRaw !== "" && non > actual + EPS) errs.nonRecyclable = `Non-recyclable weight cannot exceed the actual collected weight (${actual} kg).`;
      if (!errs.recyclable && !errs.nonRecyclable && recRaw !== "" && nonRaw !== "" && round2(rec + non) > actual + EPS) {
        errs.sum = `Recyclable + non-recyclable (${round2(rec + non)} kg) cannot exceed the actual weight (${actual} kg).`;
      }
    }
    // The recycling center is optional, but if one is chosen it must be an active center.
    if (!centersError && form.recyclingCenterId && !centers.some((c) => c.id === form.recyclingCenterId)) {
      errs.center = "Select an active recycling center from the list, or leave it empty.";
    }
    if ((form.notes || "").length > 500) errs.notes = "Notes must be 500 characters or fewer.";
    return errs;
  };

  const saveItem = async (it: RequestItem, status: "PENDING" | "PROCESSED") => {
    if (!request || savingId || readOnly) return;
    const form = forms[it._id] || { recyclableWeight: "", nonRecyclableWeight: "", recyclingCenterId: "", notes: "" };
    const errs = validateItem(it, form, status === "PROCESSED");
    setItemErrors((prev) => ({ ...prev, [it._id]: errs }));
    if (Object.keys(errs).length > 0) {
      toast.error("Please fix the highlighted fields before saving.");
      return;
    }

    const recRaw = form.recyclableWeight.trim();
    const nonRaw = form.nonRecyclableWeight.trim();
    const payloadItem =
      status === "PROCESSED"
        ? {
            itemId: it._id,
            recyclableWeight: round2(Number(recRaw)),
            nonRecyclableWeight: round2(Number(nonRaw)),
            recyclingCenterId: form.recyclingCenterId || null,
            notes: form.notes.trim(),
            status,
          }
        : {
            itemId: it._id,
            recyclableWeight: recRaw === "" ? null : round2(Number(recRaw)),
            nonRecyclableWeight: nonRaw === "" ? null : round2(Number(nonRaw)),
            recyclingCenterId: form.recyclingCenterId || null,
            notes: form.notes.trim(),
            status,
          };

    setSavingId(it._id);
    try {
      const fresh = await api<OperatorRecyclingRequest>(`/api/operator/recycling/${request._id}`, {
        method: "PUT",
        body: { items: [payloadItem] },
      });
      // Reset only the saved item's form from the fresh server state (keeps unsaved edits of other items)
      setRequest(fresh);
      const freshItem = (fresh.items || []).find((x) => x._id === it._id);
      setForms((prev) => ({
        ...prev,
        [it._id]: freshItem ? initialForms([freshItem])[it._id] : prev[it._id],
      }));
      setItemErrors((prev) => ({ ...prev, [it._id]: {} }));
      toast.success(
        status === "PROCESSED"
          ? `${it.categoryName} marked as processed`
          : `${it.categoryName} saved as pending — you can finish it later`
      );
    } catch (err) {
      const msg = getErrorMessage(err);
      setItemErrors((prev) => ({ ...prev, [it._id]: { _submit: msg } }));
      toast.error(msg);
    } finally {
      setSavingId(null);
    }
  };

  const completeRecycling = async () => {
    if (!request || completing || readOnly || !allProcessed) return;
    const ok = await confirm({
      title: "Complete recycling for this request?",
      description: `All ${stats.total} item(s) are processed. Completing marks request ${request.requestNumber} as COMPLETED and notifies the customer. This cannot be undone.`,
      confirmLabel: "Complete recycling",
      tone: "default",
    });
    if (!ok) return;
    setCompleting(true);
    try {
      const fresh = await api<OperatorRecyclingRequest>(`/api/operator/recycling/${request._id}/complete`, { method: "POST" });
      hydrate(fresh);
      toast.success("Recycling completed — the customer has been notified");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  if (loading && !request) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-40" />
        <div className="surface-card space-y-3 p-6">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-2 w-full max-w-sm rounded-full" />
        </div>
        <div className="surface-card space-y-4 p-6">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="space-y-4">
        <Link href="/operator/recycling" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to recycling
        </Link>
        <div className="surface-card">
          {notFound ? (
            <ErrorState
              title="Recycling record not found"
              message="This request doesn't exist, isn't assigned to you, or hasn't been paid yet. Recycling is only available for paid or completed requests assigned to you."
              onRetry={() => void load()}
            />
          ) : (
            <ErrorState title="Couldn't load this recycling record" message={error || "Please try again."} onRetry={() => void load()} />
          )}
        </div>
      </div>
    );
  }

  const customer = personOf(request.customer);
  const pct = stats.total > 0 ? Math.round((stats.processed / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link href="/operator/recycling" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to recycling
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
              Customer: <span className="font-semibold text-ink">{customer?.name || "—"}</span> ·{" "}
              {refName(request.pickup?.areaName, "—")}
              {request.pickup?.city ? `, ${request.pickup.city}` : ""} ·{" "}
              {request.collection?.date || request.collection?.collectedAt
                ? `Collected ${formatDate(request.collection.date || request.collection.collectedAt)}`
                : "Collected"}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Actual weight</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">{formatWeight(stats.totalActual, 2)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Recyclable recovered</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#0F6B46]">{formatWeight(stats.recyclable, 2)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Non-recyclable</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">{formatWeight(stats.nonRecyclable, 2)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Paid amount</p>
                <p className="mt-0.5 font-display text-lg font-bold text-ink">{formatTaka(request.finalFee)}</p>
              </div>
            </div>

            <div className="mt-5 max-w-md">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-muted">
                  {stats.processed} of {stats.total} item{stats.total === 1 ? "" : "s"} processed
                </span>
                <span className="font-semibold tabular-nums text-ink">{pct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-sand">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", readOnly ? "bg-[#0F6B46]" : "bg-[#C9F26B]")}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
            {readOnly ? (
              <span className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-50 px-5 text-sm font-semibold text-[#0F6B46] ring-1 ring-emerald-100">
                <CheckCircle2 className="h-4 w-4" /> Recycling completed
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void completeRecycling()}
                disabled={completing || !allProcessed}
                title={allProcessed ? undefined : "Save every item as processed before completing recycling"}
                className={cn(
                  "btn h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-none disabled:cursor-not-allowed disabled:opacity-50",
                  allProcessed ? "btn-primary shadow-lg shadow-emerald-900/15" : "border border-line bg-white text-ink hover:bg-cream"
                )}
              >
                {completing ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                {completing ? "Completing…" : "Complete recycling"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void load()}
              className="btn h-11 min-h-0 rounded-full border border-line bg-white px-5 text-sm text-ink shadow-none hover:bg-cream"
            >
              Refresh
            </button>
          </div>
        </div>

        {readOnly ? (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>This request is completed. Every item has been processed and the record is now read-only.</span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 border-t border-emerald-100 bg-emerald-50/70 px-5 py-3.5 text-xs leading-relaxed text-emerald-900 sm:px-6">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              For each item, the <span className="font-semibold">recyclable + non-recyclable weights must equal the actual collected weight</span>.
              Optionally choose an active recycling center, then save each item as processed. You can save items as pending and finish them later.
            </span>
          </div>
        )}
      </section>

      {centersError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> Couldn&apos;t load the recycling centers: {centersError}
          </span>
          <button type="button" onClick={() => void loadCenters()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : null}
      {!centersError && centers.length === 0 ? (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            No active recycling centers are available right now. A recycling center is optional, so you can still process items without one —
            it will simply be left unlinked to a center.
          </span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        {/* Item forms */}
        <div className="space-y-5">
          {items.map((it, idx) => {
            const form = forms[it._id] || { recyclableWeight: "", nonRecyclableWeight: "", recyclingCenterId: "", notes: "" };
            const errs = itemErrors[it._id] || {};
            const actual = Number(it.actualWeight || 0);
            const recNum = form.recyclableWeight.trim() === "" ? NaN : Number(form.recyclableWeight);
            const nonNum = form.nonRecyclableWeight.trim() === "" ? NaN : Number(form.nonRecyclableWeight);
            const hasBoth = Number.isFinite(recNum) && Number.isFinite(nonNum);
            const sum = hasBoth ? round2(recNum + nonNum) : null;
            const diff = sum === null ? null : round2(sum - actual);
            const balanced = diff !== null && Math.abs(diff) <= EPS;
            const savedProcessed = it.recycling?.status === "PROCESSED";
            const isSaving = savingId === it._id;
            const savedCenterName = refName(it.recycling?.recyclingCenter, "") || it.recycling?.recyclingCenterName || "";

            return (
              <section key={it._id} className="surface-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream/40 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-forest text-xs font-bold text-lime-brand">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-ink">{it.categoryName}</p>
                      <p className="text-[11px] text-muted">
                        Actual weight <span className="font-semibold text-ink">{formatWeight(actual, 2)}</span>
                        {it.description ? ` · ${it.description}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {savedProcessed && savedCenterName ? (
                      <span className="hidden max-w-[200px] truncate text-[11px] text-muted sm:inline">Saved: {savedCenterName}</span>
                    ) : null}
                    <RecyclingBadge status={it.recycling?.status || "PENDING"} />
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="label-text-sm">Recyclable weight (kg)</span>
                      <span className="relative mt-1.5 block">
                        <Leaf className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0F6B46]" />
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max={actual}
                          step="0.01"
                          value={form.recyclableWeight}
                          disabled={readOnly || isSaving}
                          onChange={(e) => onRecyclableChange(it, e.target.value)}
                          placeholder="e.g. 3.5"
                          className={cn(
                            "input h-11 w-full rounded-xl bg-white pl-9 text-sm outline-none transition focus:border-[#0F6B46] disabled:bg-cream disabled:text-muted",
                            errs.recyclable ? "border-red-300" : "border-line"
                          )}
                          aria-invalid={Boolean(errs.recyclable)}
                        />
                      </span>
                      {errs.recyclable ? <span className="mt-1 block text-[11px] font-medium text-red-600">{errs.recyclable}</span> : null}
                    </label>

                    <label className="block">
                      <span className="label-text-sm">Non-recyclable weight (kg)</span>
                      <span className="relative mt-1.5 block">
                        <Trash2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max={actual}
                          step="0.01"
                          value={form.nonRecyclableWeight}
                          disabled={readOnly || isSaving}
                          onChange={(e) => updateForm(it._id, { nonRecyclableWeight: e.target.value })}
                          placeholder="Remaining weight"
                          className={cn(
                            "input h-11 w-full rounded-xl bg-white pl-9 text-sm outline-none transition focus:border-[#0F6B46] disabled:bg-cream disabled:text-muted",
                            errs.nonRecyclable ? "border-red-300" : "border-line"
                          )}
                          aria-invalid={Boolean(errs.nonRecyclable)}
                        />
                      </span>
                      {errs.nonRecyclable ? <span className="mt-1 block text-[11px] font-medium text-red-600">{errs.nonRecyclable}</span> : null}
                    </label>
                  </div>

                  {/* Balance indicator */}
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[11px]",
                      sum === null
                        ? "border-line bg-cream/50 text-muted"
                        : balanced
                          ? "border-emerald-200 bg-emerald-50/70 text-[#0F6B46]"
                          : "border-amber-200 bg-amber-50/70 text-amber-800"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {sum === null ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" /> Type the recyclable weight and the non-recyclable remainder is filled in for you.
                        </>
                      ) : balanced ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> {round2(recNum)} kg recyclable + {round2(nonNum)} kg non-recyclable = {actual} kg actual
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" /> Sum is {sum} kg — {diff !== null && diff > 0 ? `${diff} kg too high` : `${Math.abs(diff ?? 0)} kg short`} of the {actual} kg actual weight
                        </>
                      )}
                    </span>
                    {!readOnly && sum !== null && !balanced ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (Number.isFinite(recNum) && recNum >= 0 && recNum <= actual + EPS) {
                            updateForm(it._id, { nonRecyclableWeight: String(round2(Math.max(0, actual - recNum))) });
                          }
                        }}
                        className="font-semibold underline underline-offset-2"
                      >
                        Fix non-recyclable weight
                      </button>
                    ) : null}
                  </div>
                  {errs.sum ? <p className="text-[11px] font-medium text-red-600">{errs.sum}</p> : null}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="label-text-sm">
                        Recycling center <span className="font-normal text-muted">(optional)</span>
                      </span>
                      <span className="relative mt-1.5 block">
                        <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                        <select
                          value={form.recyclingCenterId}
                          disabled={readOnly || isSaving}
                          onChange={(e) => updateForm(it._id, { recyclingCenterId: e.target.value })}
                          className={cn(
                            "select h-11 w-full rounded-xl bg-white pl-9 text-sm outline-none transition focus:border-[#0F6B46] disabled:bg-cream disabled:text-muted",
                            errs.center ? "border-red-300" : "border-line"
                          )}
                          aria-invalid={Boolean(errs.center)}
                        >
                          <option value="">Select a center (optional)</option>
                          {centers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                              {c.city ? ` — ${c.city}` : ""}
                            </option>
                          ))}
                          {/* Keep the currently saved center visible even if it was deactivated */}
                          {form.recyclingCenterId && !centers.some((c) => c.id === form.recyclingCenterId) ? (
                            <option value={form.recyclingCenterId}>{savedCenterName || "Previously saved center"} (inactive)</option>
                          ) : null}
                        </select>
                      </span>
                      {errs.center ? <span className="mt-1 block text-[11px] font-medium text-red-600">{errs.center}</span> : null}
                    </label>

                    <label className="block">
                      <span className="label-text-sm">
                        Processing notes <span className="font-normal text-muted">(optional)</span>
                      </span>
                      <input
                        type="text"
                        value={form.notes}
                        disabled={readOnly || isSaving}
                        onChange={(e) => updateForm(it._id, { notes: e.target.value })}
                        maxLength={500}
                        placeholder="e.g. Cleaned, baled and sent for pelletizing"
                        className={cn(
                          "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46] disabled:bg-cream disabled:text-muted",
                          errs.notes ? "border-red-300" : "border-line"
                        )}
                      />
                    </label>
                  </div>

                  {errs._submit ? (
                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {errs._submit}
                    </div>
                  ) : null}

                  {readOnly ? (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl bg-cream/60 px-3.5 py-2.5 text-[11px] text-muted">
                      {it.recycling?.processedAt ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" /> Processed {formatDate(it.recycling.processedAt)}
                        </span>
                      ) : null}
                      {savedCenterName ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5" /> {savedCenterName}
                        </span>
                      ) : null}
                      {it.recycling?.processedBy && personOf(it.recycling.processedBy)?.name ? (
                        <span className="inline-flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5" /> by {personOf(it.recycling.processedBy)?.name}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line/70 pt-4">
                      <button
                        type="button"
                        onClick={() => void saveItem(it, "PENDING")}
                        disabled={isSaving || savingId !== null}
                        className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50"
                      >
                        {isSaving ? <Spinner className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />} Save as pending
                      </button>
                      <button
                        type="button"
                        onClick={() => void saveItem(it, "PROCESSED")}
                        disabled={isSaving || savingId !== null}
                        className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-xs shadow-none disabled:opacity-50"
                      >
                        {isSaving ? <Spinner className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {savedProcessed ? "Update processed item" : "Save & mark processed"}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <section className="surface-card p-5">
            <h2 className="font-display text-base font-bold text-ink">Recycling checklist</h2>
            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-muted">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-[10px] font-bold text-[#0F6B46]">1</span>
                <span>
                  Weigh the <span className="font-semibold text-ink">recyclable</span> and <span className="font-semibold text-ink">non-recyclable</span>{" "}
                  portions of each item. Together they must equal the actual collected weight.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-[10px] font-bold text-[#0F6B46]">2</span>
                <span>Optionally pick the active recycling center where the material is processed.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-[10px] font-bold text-[#0F6B46]">3</span>
                <span>
                  Save each item as <span className="font-semibold text-ink">processed</span>. Pending items can be saved and completed later.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-[10px] font-bold text-[#0F6B46]">4</span>
                <span>When every item is processed, press <span className="font-semibold text-ink">Complete recycling</span>.</span>
              </li>
            </ul>
          </section>

          <section className="surface-card p-5">
            <h2 className="font-display text-base font-bold text-ink">Customer &amp; pickup</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Customer</dt>
                  <dd className="mt-0.5 truncate font-medium text-ink">{customer?.name || "—"}</dd>
                  {customer?.phoneNumber ? <dd className="text-xs text-muted">{customer.phoneNumber}</dd> : null}
                  {customer?.email ? <dd className="truncate text-xs text-muted">{customer.email}</dd> : null}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Pickup address</dt>
                  <dd className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{request.pickup?.address || "—"}</dd>
                  <dd className="mt-0.5 text-xs text-muted">
                    {refName(request.pickup?.areaName, "—")}
                    {request.pickup?.city ? `, ${request.pickup.city}` : ""}
                  </dd>
                </div>
              </div>
              {request.collection?.date || request.collection?.collectedAt ? (
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Collected on</dt>
                    <dd className="mt-0.5 text-ink">{formatDate(request.collection.date || request.collection.collectedAt)}</dd>
                  </div>
                </div>
              ) : null}
            </dl>
            {request.collection?.proofImage ? (
              <a href={request.collection.proofImage} target="_blank" rel="noreferrer" className="mt-4 block overflow-hidden rounded-2xl border border-line bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={request.collection.proofImage} alt="Collection proof" className="h-36 w-full object-cover" />
                <span className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-medium text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0F6B46]" /> Collection proof photo
                </span>
              </a>
            ) : null}
          </section>

          <section className="surface-card p-5">
            <h2 className="font-display text-base font-bold text-ink">Completion status</h2>
            <div className="mt-4 flex items-center gap-3">
              {readOnly ? (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#C9F26B]/45 text-[#0C2B22]">
                  <Recycle className="h-5 w-5" />
                </span>
              )}
              <div>
                <p className="text-sm font-semibold text-ink">
                  {readOnly ? "Completed" : allProcessed ? "Ready to complete" : `${stats.total - stats.processed} item(s) still pending`}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {stats.processed} processed · {stats.total - stats.processed} pending of {stats.total}
                </p>
              </div>
            </div>
            {!readOnly ? (
              <button
                type="button"
                onClick={() => void completeRecycling()}
                disabled={completing}
                className="btn btn-primary mt-4 h-11 min-h-0 w-full gap-2 rounded-full text-sm shadow-none disabled:opacity-60"
              >
                {completing ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                {completing ? "Completing…" : "Complete recycling"}
              </button>
            ) : (
              <p className="mt-3 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#2c4a3d]">
                Request {request.requestNumber} is complete. The customer has been notified and the record can no longer be edited.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
