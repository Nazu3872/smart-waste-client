"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  ImagePlus,
  Leaf,
  LoaderCircle,
  MapPin,
  PackagePlus,
  Plus,
  Recycle,
  Scale,
  Search,
  Trash2,
  Truck,
  Weight,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { api, getErrorMessage } from "@/lib/api";
import { TIME_SLOTS } from "@/lib/constants";
import { uploadImage, validateImageFile } from "@/lib/upload";
import type { Category, CollectionRequest, ServiceArea } from "@/lib/types";
import { cn, formatTaka, formatWeight, todayInput } from "@/lib/utils";

interface PickupItem {
  categoryId: string;
  category: Category;
  estimatedWeight: string;
  description: string;
  wasteImage: string;
  wasteImagePublicId: string;
  uploading: boolean;
  uploadError: string;
}

const STEPS = [
  { n: 1, title: "Categories", icon: Recycle },
  { n: 2, title: "Weight & photos", icon: Scale },
  { n: 3, title: "Pickup details", icon: Truck },
  { n: 4, title: "Review", icon: ClipboardList },
  { n: 5, title: "Submit", icon: CheckCircle2 },
] as const;

export default function RequestPickupClient() {
  const searchParams = useSearchParams();
  const prefillCategory = searchParams.get("category") || "";

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState("");
  const [prefillNote, setPrefillNote] = useState("");

  const [selected, setSelected] = useState<PickupItem[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [areasLoading, setAreasLoading] = useState(true);
  const [areasError, setAreasError] = useState<string | null>(null);

  const [address, setAddress] = useState("");
  const [areaId, setAreaId] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTimeSlot, setPreferredTimeSlot] = useState("");
  const [instructions, setInstructions] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CollectionRequest | null>(null);
  const prefillApplied = useRef(false);

  const today = todayInput();

  const loadCategories = useCallback(async () => {
    try {
      setCatLoading(true);
      setCatError(null);
      const data = await api<Category[]>("/api/public/categories?limit=50", { auth: false });
      setCategories(data);
    } catch (err) {
      setCatError(getErrorMessage(err));
    } finally {
      setCatLoading(false);
    }
  }, []);

  const loadAreas = useCallback(async () => {
    try {
      setAreasLoading(true);
      setAreasError(null);
      const data = await api<ServiceArea[]>("/api/areas/active");
      setAreas(data);
    } catch (err) {
      setAreasError(getErrorMessage(err));
    } finally {
      setAreasLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
    void loadAreas();
  }, [loadCategories, loadAreas]);

  // Pre-select the category from ?category=<id> once the catalog has loaded
  useEffect(() => {
    if (prefillApplied.current || catLoading || !prefillCategory) return;
    prefillApplied.current = true;
    const cat = categories.find((c) => c._id === prefillCategory);
    if (cat) {
      setSelected((prev) =>
        prev.some((i) => i.categoryId === cat._id)
          ? prev
          : [
              ...prev,
              {
                categoryId: cat._id,
                category: cat,
                estimatedWeight: "",
                description: "",
                wasteImage: "",
                wasteImagePublicId: "",
                uploading: false,
                uploadError: "",
              },
            ]
      );
      setPrefillNote(`${cat.name} has been pre-selected from the categories page.`);
    }
  }, [catLoading, categories, prefillCategory]);

  const toggleCategory = (cat: Category) => {
    setSelected((prev) => {
      if (prev.some((i) => i.categoryId === cat._id)) {
        return prev.filter((i) => i.categoryId !== cat._id);
      }
      return [
        ...prev,
        {
          categoryId: cat._id,
          category: cat,
          estimatedWeight: "",
          description: "",
          wasteImage: "",
          wasteImagePublicId: "",
          uploading: false,
          uploadError: "",
        },
      ];
    });
    setErrors((e) => {
      if (!e.categories) return e;
      const next = { ...e };
      delete next.categories;
      return next;
    });
  };

  const updateItem = (categoryId: string, patch: Partial<PickupItem>) => {
    setSelected((prev) => prev.map((i) => (i.categoryId === categoryId ? { ...i, ...patch } : i)));
  };

  const removeItem = (categoryId: string) => {
    setSelected((prev) => prev.filter((i) => i.categoryId !== categoryId));
  };

  const onPickPhoto = async (categoryId: string, file: File | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      updateItem(categoryId, { uploadError: problem });
      toast.error(problem);
      return;
    }
    updateItem(categoryId, { uploading: true, uploadError: "" });
    try {
      const uploaded = await uploadImage(file, "waste");
      updateItem(categoryId, { wasteImage: uploaded.url, wasteImagePublicId: uploaded.publicId, uploading: false });
      toast.success("Waste photo uploaded");
    } catch (err) {
      const msg = getErrorMessage(err);
      updateItem(categoryId, { uploading: false, uploadError: msg });
      toast.error(msg);
    }
  };

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.acceptedExamples.some((e) => e.toLowerCase().includes(q))
    );
  }, [categories, catSearch]);

  const estimatedFee = useMemo(
    () =>
      selected.reduce((sum, i) => {
        const w = Number(i.estimatedWeight);
        if (!Number.isFinite(w) || w <= 0) return sum;
        return sum + w * Number(i.category.pricePerKg || 0);
      }, 0),
    [selected]
  );
  const totalEstimatedWeight = useMemo(
    () =>
      selected.reduce((sum, i) => {
        const w = Number(i.estimatedWeight);
        return sum + (Number.isFinite(w) && w > 0 ? w : 0);
      }, 0),
    [selected]
  );

  const selectedArea = areas.find((a) => a._id === areaId) || null;

  const validateStep = (target: number): boolean => {
    const next: Record<string, string> = {};
    if (target >= 1) {
      if (selected.length === 0) next.categories = "Select at least one waste category to continue.";
    }
    if (target >= 2) {
      for (const item of selected) {
        const w = Number(item.estimatedWeight);
        if (!item.estimatedWeight.trim() || !Number.isFinite(w) || w <= 0) {
          next[`weight_${item.categoryId}`] = `Enter an estimated weight greater than 0 for ${item.category.name}.`;
        } else if (w > 10000) {
          next[`weight_${item.categoryId}`] = "Estimated weight looks too large (max 10,000 kg).";
        }
      }
    }
    if (target >= 3) {
      if (address.trim().length < 5) next.address = "Please enter your full pickup address (at least 5 characters).";
      else if (address.trim().length > 300) next.address = "Address is too long.";
      if (!areaId) next.areaId = "Please select your service area.";
      if (!preferredDate) next.preferredDate = "Please choose a preferred pickup date.";
      else if (preferredDate < today) next.preferredDate = "Preferred date cannot be in the past.";
      if (!preferredTimeSlot) next.preferredTimeSlot = "Please choose a preferred time slot.";
      if (instructions.trim().length > 500) next.instructions = "Instructions must be 500 characters or fewer.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (step === 5) return;
    if (!validateStep(step)) return;
    if (step === 2 && selected.some((i) => i.uploading)) {
      toast.info("Please wait for the photo upload to finish.");
      return;
    }
    setStep((s) => Math.min(5, s + 1));
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
  };

  const submit = async () => {
    if (submitting) return;
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;
    if (selected.some((i) => i.uploading)) {
      toast.info("Please wait for the photo upload to finish.");
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      const payload = {
        items: selected.map((i) => ({
          categoryId: i.categoryId,
          estimatedWeight: Number(i.estimatedWeight),
          description: i.description.trim(),
          wasteImage: i.wasteImage || "",
        })),
        pickup: {
          address: address.trim(),
          areaId,
          preferredDate,
          preferredTimeSlot,
          instructions: instructions.trim(),
        },
      };
      const res = await api<CollectionRequest>("/api/requests", { method: "POST", body: payload });
      setCreated(res);
      setStep(5);
      toast.success("Pickup request submitted successfully!");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(msg);
      setErrors({ submit: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelected([]);
    setAddress("");
    setAreaId("");
    setPreferredDate("");
    setPreferredTimeSlot("");
    setInstructions("");
    setErrors({});
    setCreated(null);
    setStep(1);
    setPrefillNote("");
    prefillApplied.current = true;
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ── Success screen ─────────────────────────────────────────
  if (created) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="surface-card overflow-hidden">
          <div className="relative overflow-hidden bg-forest px-6 pb-10 pt-9 text-center text-white sm:px-10">
            <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#C9F26B]/15 blur-2xl" aria-hidden="true" />
            <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#C9F26B] text-[#0C2B22]">
              <Check className="h-8 w-8" strokeWidth={2.5} />
            </div>
            <h1 className="relative mt-5 font-display text-2xl font-bold sm:text-[1.8rem]">Pickup request submitted!</h1>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/70">
              Our team will review your request and assign an operator. You&apos;ll get a notification as soon as it&apos;s approved and
              scheduled.
            </p>
            <div className="relative mx-auto mt-6 inline-flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.07] px-6 py-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">Request number</span>
              <span className="mt-1 font-mono text-lg font-bold text-[#C9F26B]">{created.requestNumber}</span>
            </div>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-cream/60 p-4">
                <p className="text-[11px] font-medium text-muted">Estimated weight</p>
                <p className="mt-1 font-display text-lg font-bold text-ink">{formatWeight(totalEstimatedWeight, 1)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 p-4">
                <p className="text-[11px] font-medium text-muted">Estimated fee</p>
                <p className="mt-1 font-display text-lg font-bold text-ink">{formatTaka(created.estimatedFee ?? estimatedFee)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-cream/60 p-4">
                <p className="text-[11px] font-medium text-muted">Items</p>
                <p className="mt-1 font-display text-lg font-bold text-ink">{created.items?.length ?? selected.length}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-[#2c4a3d]">
              <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
              <span>
                The price per kg of each category has been saved with your request. Your final fee will be calculated from the actual
                weights recorded at pickup — you&apos;ll only pay after collection.
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link href={`/dashboard/requests/${created._id}`} className="btn btn-primary h-11 min-h-0 flex-1 gap-2 rounded-full text-sm shadow-none">
                View request details <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/dashboard/requests" className="btn h-11 min-h-0 flex-1 rounded-full border border-line bg-white text-sm text-ink shadow-none hover:bg-cream">
                Go to my requests
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="btn h-11 min-h-0 flex-1 gap-2 rounded-full border border-line bg-white text-sm text-ink shadow-none hover:bg-cream"
              >
                <Plus className="h-4 w-4" /> New request
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Request a Pickup"
        description="Schedule a doorstep pickup in five quick steps. You only pay after your waste is collected and weighed."
        actions={
          <Link href="/dashboard/requests" className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream">
            <ClipboardList className="h-3.5 w-3.5" /> My requests
          </Link>
        }
      />

      {/* Stepper */}
      <ol className="surface-card grid grid-cols-5 gap-1 p-2 sm:gap-2 sm:p-3">
        {STEPS.map((s) => {
          const done = step > s.n;
          const active = step === s.n;
          const Icon = s.icon;
          return (
            <li key={s.n} className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (s.n < step) {
                    setErrors({});
                    setStep(s.n);
                  }
                }}
                disabled={s.n >= step}
                className={cn(
                  "flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition sm:flex-row sm:gap-2.5 sm:px-3",
                  active ? "bg-forest text-white" : done ? "bg-emerald-50 text-[#0F6B46]" : "text-muted",
                  s.n < step && "cursor-pointer hover:bg-emerald-100/60"
                )}
                aria-current={active ? "step" : undefined}
              >
                <span
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold sm:h-8 sm:w-8",
                    active ? "bg-[#C9F26B] text-[#0C2B22]" : done ? "bg-[#0F6B46] text-white" : "bg-sand text-muted"
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-semibold sm:text-xs">{s.title}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Step content */}
      <div className="surface-card p-5 sm:p-6 lg:p-7">
        {/* ══════════ STEP 1: CATEGORIES ══════════ */}
        {step === 1 ? (
          <div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">What would you like us to collect?</h2>
                <p className="mt-1 text-sm text-muted">Select one or more categories. Each category can be added once per request.</p>
              </div>
              <label className="relative block w-full sm:w-64">
                <span className="sr-only">Search categories</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Search categories…"
                  className="input h-10 w-full rounded-full border-line bg-cream/50 pl-9 text-sm outline-none focus:border-[#0F6B46]"
                />
              </label>
            </div>

            {prefillNote ? (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs font-medium text-[#2c4a3d]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F6B46]" /> {prefillNote}
              </div>
            ) : null}
            {errors.categories ? (
              <div role="alert" className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" /> {errors.categories}
              </div>
            ) : null}

            {catLoading ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="skeleton-shimmer h-40 rounded-2xl" />
                ))}
              </div>
            ) : catError ? (
              <ErrorState title="Couldn't load waste categories" message={catError} onRetry={() => void loadCategories()} className="mt-4" />
            ) : filteredCategories.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-line bg-cream/50 px-5 py-8 text-center text-sm text-muted">
                {categories.length === 0
                  ? "No waste categories are active right now. Please check back soon."
                  : `No categories match “${catSearch.trim()}”.`}
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCategories.map((cat) => {
                  const isSelected = selected.some((i) => i.categoryId === cat._id);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      aria-pressed={isSelected}
                      className={cn(
                        "group relative flex flex-col overflow-hidden rounded-2xl border text-left transition",
                        isSelected
                          ? "border-[#0F6B46] bg-emerald-50/40 shadow-md shadow-emerald-900/5 ring-2 ring-[#0F6B46]/20"
                          : "border-line bg-white hover:-translate-y-0.5 hover:border-[#0F6B46]/40 hover:shadow-md"
                      )}
                    >
                      <div className="relative h-28 w-full overflow-hidden bg-[#EEF3E4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={cat.image} alt={cat.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0F6B46] shadow-sm">
                          {formatTaka(cat.pricePerKg, 0)} / kg
                        </span>
                        <span
                          className={cn(
                            "absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full border-2 transition",
                            isSelected ? "border-[#0F6B46] bg-[#0F6B46] text-white" : "border-white bg-white/85 text-transparent"
                          )}
                          aria-hidden="true"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <p className="font-display text-sm font-semibold text-ink">{cat.name}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{cat.description}</p>
                        <span className={cn("mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold", isSelected ? "text-[#0F6B46]" : "text-muted")}>
                          {isSelected ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Added to request
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" /> Select category
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* ══════════ STEP 2: WEIGHT, DESCRIPTION & PHOTO ══════════ */}
        {step === 2 ? (
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Estimated weight &amp; photos</h2>
            <p className="mt-1 text-sm text-muted">
              Tell us roughly how much you have of each category. This gives you an estimate — your final fee uses the actual weight
              measured at pickup. Adding a photo is optional but helps our operators prepare.
            </p>

            <div className="mt-6 space-y-4">
              {selected.map((item) => {
                const w = Number(item.estimatedWeight);
                const lineEstimate = Number.isFinite(w) && w > 0 ? w * Number(item.category.pricePerKg || 0) : 0;
                const err = errors[`weight_${item.categoryId}`];
                return (
                  <div key={item.categoryId} className="rounded-2xl border border-line bg-cream/30 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EEF3E4] ring-1 ring-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.category.image} alt="" className="h-full w-full object-cover" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-ink">{item.category.name}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            Saved price: <span className="font-semibold text-[#0F6B46]">{formatTaka(item.category.pricePerKg, 0)} / kg</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid flex-[1.4] gap-3 sm:grid-cols-[150px_1fr]">
                        <label className="block">
                          <span className="label-text-sm">Estimated weight (kg)</span>
                          <span className="relative mt-1.5 block">
                            <Weight className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              step="0.1"
                              value={item.estimatedWeight}
                              onChange={(e) => {
                                updateItem(item.categoryId, { estimatedWeight: e.target.value });
                                setErrors((prev) => {
                                  if (!prev[`weight_${item.categoryId}`]) return prev;
                                  const next = { ...prev };
                                  delete next[`weight_${item.categoryId}`];
                                  return next;
                                });
                              }}
                              placeholder="e.g. 5"
                              className={cn(
                                "input h-11 w-full rounded-xl bg-white pl-9 text-sm outline-none transition focus:border-[#0F6B46]",
                                err ? "border-red-300" : "border-line"
                              )}
                              aria-invalid={Boolean(err)}
                            />
                          </span>
                          {err ? <span className="mt-1 block text-[11px] font-medium text-red-600">{err}</span> : null}
                        </label>

                        <label className="block">
                          <span className="label-text-sm">
                            Description <span className="font-normal text-muted">(optional)</span>
                          </span>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateItem(item.categoryId, { description: e.target.value })}
                            maxLength={500}
                            placeholder="e.g. 20 plastic bottles and a broken bucket"
                            className="input mt-1.5 h-11 w-full rounded-xl border-line bg-white text-sm outline-none transition focus:border-[#0F6B46]"
                          />
                        </label>
                      </div>

                      {/* Photo upload */}
                      <div className="w-full lg:w-[190px]">
                        <span className="label-text-sm">
                          Waste photo <span className="font-normal text-muted">(optional)</span>
                        </span>
                        {item.wasteImage ? (
                          <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-line bg-white p-2">
                            <a href={item.wasteImage} target="_blank" rel="noreferrer" className="block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={item.wasteImage} alt="Waste preview" className="h-full w-full object-cover" />
                            </a>
                            <div className="min-w-0 flex-1 text-[11px]">
                              <p className="font-semibold text-[#0F6B46]">Photo added</p>
                              <button
                                type="button"
                                onClick={() => updateItem(item.categoryId, { wasteImage: "", wasteImagePublicId: "" })}
                                className="mt-0.5 inline-flex items-center gap-1 text-muted hover:text-red-600"
                              >
                                <Trash2 className="h-3 w-3" /> Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            className={cn(
                              "mt-1.5 flex h-[62px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-white px-3 text-xs font-medium transition hover:border-[#0F6B46] hover:bg-emerald-50/40",
                              item.uploading ? "pointer-events-none border-line text-muted" : "border-line text-[#3b4a43]"
                            )}
                          >
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              disabled={item.uploading}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                void onPickPhoto(item.categoryId, f);
                              }}
                            />
                            {item.uploading ? (
                              <>
                                <LoaderCircle className="h-4 w-4 animate-spin text-[#0F6B46]" /> Uploading…
                              </>
                            ) : (
                              <>
                                <ImagePlus className="h-4 w-4 text-[#0F6B46]" /> Add photo
                              </>
                            )}
                          </label>
                        )}
                        {item.uploadError ? <p className="mt-1 text-[11px] font-medium text-red-600">{item.uploadError}</p> : null}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs">
                      <span className="text-muted">
                        {lineEstimate > 0 ? (
                          <>
                            Estimate for this item:{" "}
                            <span className="font-semibold text-ink">
                              {formatWeight(w, 2)} × {formatTaka(item.category.pricePerKg)} = {formatTaka(lineEstimate)}
                            </span>
                          </>
                        ) : (
                          "Enter a weight to see the estimate for this item."
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.categoryId)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" /> Remove category
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-medium text-white/60">Running estimate (before weighing)</p>
                <p className="mt-0.5 text-xs text-white/70">
                  {formatWeight(totalEstimatedWeight, 1)} across {selected.length} {selected.length === 1 ? "category" : "categories"}
                </p>
              </div>
              <p className="font-display text-2xl font-bold text-[#C9F26B]">{formatTaka(estimatedFee)}</p>
            </div>
          </div>
        ) : null}

        {/* ══════════ STEP 3: PICKUP DETAILS ══════════ */}
        {step === 3 ? (
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Pickup details</h2>
            <p className="mt-1 text-sm text-muted">Where and when should our operator collect your waste?</p>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <label className="block lg:col-span-2">
                <span className="label-text-sm">Pickup address</span>
                <span className="relative mt-1.5 block">
                  <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={3}
                    maxLength={300}
                    placeholder="House / flat, road, block, landmark — full address so our operator can find you easily."
                    className={cn(
                      "textarea w-full rounded-xl bg-white pl-10 pt-3 text-sm outline-none transition focus:border-[#0F6B46]",
                      errors.address ? "border-red-300" : "border-line"
                    )}
                    aria-invalid={Boolean(errors.address)}
                  />
                </span>
                {errors.address ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.address}</span> : null}
              </label>

              <label className="block">
                <span className="label-text-sm">Service area</span>
                {areasLoading ? (
                  <div className="skeleton-shimmer mt-1.5 h-11 w-full rounded-xl" />
                ) : areasError ? (
                  <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <span>Couldn&apos;t load areas.</span>
                    <button type="button" onClick={() => void loadAreas()} className="font-semibold underline">
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    <select
                      value={areaId}
                      onChange={(e) => setAreaId(e.target.value)}
                      className={cn(
                        "select mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                        errors.areaId ? "border-red-300" : "border-line"
                      )}
                      aria-invalid={Boolean(errors.areaId)}
                    >
                      <option value="">Select your area…</option>
                      {areas.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name} — {a.city}
                        </option>
                      ))}
                    </select>
                    {areas.length === 0 ? (
                      <span className="mt-1.5 block text-[11px] text-muted">No service areas are active right now. Please check back soon.</span>
                    ) : null}
                  </>
                )}
                {errors.areaId ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.areaId}</span> : null}
              </label>

              <label className="block">
                <span className="label-text-sm">Preferred pickup date</span>
                <span className="relative mt-1.5 block">
                  <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="date"
                    min={today}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className={cn(
                      "input h-11 w-full rounded-xl bg-white pl-10 text-sm outline-none transition focus:border-[#0F6B46]",
                      errors.preferredDate ? "border-red-300" : "border-line"
                    )}
                    aria-invalid={Boolean(errors.preferredDate)}
                  />
                </span>
                {errors.preferredDate ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.preferredDate}</span> : null}
              </label>

              <div className="lg:col-span-2">
                <span className="label-text-sm">Preferred time slot</span>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {TIME_SLOTS.map((slot) => {
                    const active = preferredTimeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPreferredTimeSlot(slot)}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition",
                          active
                            ? "border-[#0F6B46] bg-forest text-[#C9F26B] shadow-sm"
                            : "border-line bg-white text-[#3b4a43] hover:border-[#0F6B46]/40 hover:bg-emerald-50/40"
                        )}
                      >
                        <Clock className="h-3.5 w-3.5" /> {slot}
                      </button>
                    );
                  })}
                </div>
                {errors.preferredTimeSlot ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.preferredTimeSlot}</span> : null}
              </div>

              <label className="block lg:col-span-2">
                <span className="label-text-sm">
                  Special instructions <span className="font-normal text-muted">(optional)</span>
                </span>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Gate code, floor number, best time to call, where the waste will be kept, etc."
                  className={cn(
                    "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                    errors.instructions ? "border-red-300" : "border-line"
                  )}
                />
                <span className="mt-1 block text-right text-[11px] text-muted">{instructions.length}/500</span>
              </label>
            </div>
          </div>
        ) : null}

        {/* ══════════ STEP 4: REVIEW ══════════ */}
        {step === 4 ? (
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Review your request</h2>
            <p className="mt-1 text-sm text-muted">Double-check everything below. You can go back to any step to make changes.</p>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
              <div className="space-y-5">
                <section className="rounded-2xl border border-line p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-ink">Waste items ({selected.length})</h3>
                    <button type="button" onClick={() => setStep(1)} className="text-xs font-semibold text-[#0F6B46] hover:underline">
                      Edit
                    </button>
                  </div>
                  <ul className="mt-4 divide-y divide-line/70">
                    {selected.map((item) => {
                      const w = Number(item.estimatedWeight) || 0;
                      return (
                        <li key={item.categoryId} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                          <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EEF3E4] ring-1 ring-line">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={item.wasteImage || item.category.image} alt="" className="h-full w-full object-cover" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-ink">{item.category.name}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {formatWeight(w, 2)} × {formatTaka(item.category.pricePerKg)} / kg
                              {item.wasteImage ? " · photo attached" : ""}
                            </p>
                            {item.description ? <p className="mt-1 text-xs leading-relaxed text-muted">“{item.description}”</p> : null}
                          </div>
                          <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatTaka(w * Number(item.category.pricePerKg || 0))}</p>
                        </li>
                      );
                    })}
                  </ul>
                </section>

                <section className="rounded-2xl border border-line p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-ink">Pickup details</h3>
                    <button type="button" onClick={() => setStep(3)} className="text-xs font-semibold text-[#0F6B46] hover:underline">
                      Edit
                    </button>
                  </div>
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Address</dt>
                      <dd className="mt-1 whitespace-pre-line leading-relaxed text-ink">{address || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Service area</dt>
                      <dd className="mt-1 text-ink">{selectedArea ? `${selectedArea.name}, ${selectedArea.city}` : "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Preferred date</dt>
                      <dd className="mt-1 text-ink">{preferredDate || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Time slot</dt>
                      <dd className="mt-1 text-ink">{preferredTimeSlot || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">Instructions</dt>
                      <dd className="mt-1 leading-relaxed text-ink">{instructions.trim() || "None"}</dd>
                    </div>
                  </dl>
                </section>
              </div>

              {/* Summary */}
              <aside className="h-fit rounded-2xl bg-forest p-5 text-white sm:p-6 lg:sticky lg:top-24">
                <div className="bg-dot-grid pointer-events-none absolute" aria-hidden="true" />
                <h3 className="font-display text-base font-bold">Estimated fee</h3>
                <p className="mt-1 text-xs text-white/60">Based on your estimated weights and today&apos;s saved prices.</p>

                <ul className="mt-5 space-y-2.5 text-xs">
                  {selected.map((item) => (
                    <li key={item.categoryId} className="flex items-center justify-between gap-3">
                      <span className="truncate text-white/70">
                        {item.category.name} · {formatWeight(Number(item.estimatedWeight) || 0, 1)}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-white">
                        {formatTaka((Number(item.estimatedWeight) || 0) * Number(item.category.pricePerKg || 0))}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-[11px] text-white/55">Total estimated weight</p>
                    <p className="text-sm font-semibold text-white">{formatWeight(totalEstimatedWeight, 2)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-white/55">Estimated fee</p>
                    <p className="font-display text-2xl font-bold text-[#C9F26B]">{formatTaka(estimatedFee)}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-[11px] leading-relaxed text-white/70">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9F26B]" />
                  <span>
                    This is an estimate. After pickup, the operator records the actual weight and your final fee is recalculated from the
                    prices saved with this request.
                  </span>
                </div>
              </aside>
            </div>
          </div>
        ) : null}

        {/* ══════════ STEP 5: SUBMIT ══════════ */}
        {step === 5 && !created ? (
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#C9F26B]/45 text-[#0C2B22]">
              <PackagePlus className="h-7 w-7" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-ink">Ready to submit?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              You&apos;re requesting a pickup of <span className="font-semibold text-ink">{formatWeight(totalEstimatedWeight, 2)}</span> across{" "}
              <span className="font-semibold text-ink">
                {selected.length} {selected.length === 1 ? "category" : "categories"}
              </span>{" "}
              in <span className="font-semibold text-ink">{selectedArea?.name ?? "your area"}</span> for{" "}
              <span className="font-semibold text-ink">{preferredDate}</span> ({preferredTimeSlot}). Estimated fee:{" "}
              <span className="font-semibold text-ink">{formatTaka(estimatedFee)}</span>.
            </p>

            {errors.submit ? (
              <div role="alert" className="mt-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" /> {errors.submit}
              </div>
            ) : null}

            <button type="button" onClick={() => void submit()} disabled={submitting} className="btn btn-primary mt-7 h-12 min-h-0 w-full gap-2 rounded-full text-sm font-semibold shadow-lg shadow-emerald-900/15 disabled:opacity-60">
              {submitting ? (
                <>
                  <Spinner className="h-4 w-4" /> Submitting your request…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Submit pickup request
                </>
              )}
            </button>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              By submitting you confirm the details are accurate. No payment is needed now — you&apos;ll pay only after collection.
            </p>
          </div>
        ) : null}
      </div>

      {/* Navigation footer */}
      {!(step === 5 && !created) ? (
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 1}
            className="btn h-11 min-h-0 gap-2 rounded-full border border-line bg-white px-5 text-sm text-ink shadow-none hover:bg-cream disabled:invisible"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs text-muted sm:block">
              Step {step} of 5 · {STEPS[step - 1].title}
            </p>
            {step < 4 ? (
              <button type="button" onClick={goNext} className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-none">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : step === 4 ? (
              <button type="button" onClick={goNext} className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-6 text-sm shadow-none">
                Continue to submit <ArrowRight className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
