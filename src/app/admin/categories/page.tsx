"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Recycle,
  Search,
  Power,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ActiveBadge } from "@/components/ui/Badges";
import { apiEnvelope, getErrorMessage } from "@/lib/api";
import { useDebouncedValue } from "@/lib/hooks";
import { uploadImage, validateImageFile } from "@/lib/upload";
import type { Category, CategoryWithUsage, Pagination as PaginationMeta } from "@/lib/types";
import { buildQuery, cn, formatTaka, formatDate } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name A → Z" },
  { value: "name_desc", label: "Name Z → A" },
  { value: "price_high", label: "Price: high to low" },
  { value: "price_low", label: "Price: low to high" },
];

const EXAMPLE_SUGGESTIONS = [
  "Plastic bottles",
  "Cardboard boxes",
  "Glass jars",
  "Aluminium cans",
  "Food scraps",
  "Old batteries",
  "Newspapers",
  "Milk cartons",
];

interface FormState {
  name: string;
  description: string;
  pricePerKg: string;
  acceptedExamples: string;
  image: string;
  imagePublicId: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = {
  name: "",
  description: "",
  pricePerKg: "",
  acceptedExamples: "",
  image: "",
  imagePublicId: "",
  isActive: true,
};

interface DeleteResult {
  action: "deleted" | "deactivated";
  category: Category | null;
  message: string;
}

export default function AdminCategoriesPage() {
  const confirm = useConfirm();
  const [items, setItems] = useState<CategoryWithUsage[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryWithUsage | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), status, sort });
      const res = await apiEnvelope<CategoryWithUsage[]>(`/api/admin/categories${q}`);
      setItems(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, sort]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setUploadError("");
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryWithUsage) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description,
      pricePerKg: String(cat.pricePerKg),
      acceptedExamples: (cat.acceptedExamples || []).join(", "),
      image: cat.image,
      imagePublicId: cat.imagePublicId || "",
      isActive: cat.isActive,
    });
    setFormErrors({});
    setUploadError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const patchForm = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFormErrors((prev) => {
      const keys = Object.keys(patch);
      if (!keys.some((k) => prev[k])) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });
  };

  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setUploadError(problem);
      toast.error(problem);
      return;
    }
    setUploadError("");
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, "categories");
      patchForm({ image: uploaded.url, imagePublicId: uploaded.publicId });
      toast.success("Category image uploaded");
    } catch (err) {
      const msg = getErrorMessage(err);
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const validateForm = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const name = form.name.trim();
    const description = form.description.trim();
    if (name.length < 2) errs.name = "Category name must be at least 2 characters.";
    else if (name.length > 80) errs.name = "Category name must be 80 characters or fewer.";
    if (description.length < 5) errs.description = "Description must be at least 5 characters.";
    else if (description.length > 1000) errs.description = "Description must be 1,000 characters or fewer.";
    const price = Number(form.pricePerKg);
    if (form.pricePerKg.trim() === "" || !Number.isFinite(price)) errs.pricePerKg = "Enter a valid price per kg.";
    else if (price < 0) errs.pricePerKg = "Price per kg cannot be negative.";
    else if (price > 100000) errs.pricePerKg = "Price per kg looks too large.";
    if (!form.image) errs.image = "A category image is required. Please upload a JPG, PNG or WebP image.";
    const examples = form.acceptedExamples
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (examples.length > 25) errs.acceptedExamples = "Maximum 25 accepted examples allowed.";
    else if (examples.some((e) => e.length > 60)) errs.acceptedExamples = "Each example must be 60 characters or fewer.";
    return errs;
  };

  const submit = async () => {
    if (saving) return;
    if (uploading) {
      toast.info("Please wait for the image upload to finish.");
      return;
    }
    const errs = validateForm();
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const examples = form.acceptedExamples
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      pricePerKg: Number(form.pricePerKg),
      acceptedExamples: examples,
      image: form.image,
      imagePublicId: form.imagePublicId || "",
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editing) {
        await apiEnvelope(`/api/admin/categories/${editing._id}`, { method: "PATCH", body: payload });
        toast.success(`"${payload.name}" updated`);
      } else {
        await apiEnvelope("/api/admin/categories", { method: "POST", body: payload });
        toast.success(`"${payload.name}" created`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(msg);
      setFormErrors({ _submit: msg });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: CategoryWithUsage) => {
    if (busyId) return;
    if (cat.isActive) {
      const ok = await confirm({
        title: `Deactivate "${cat.name}"?`,
        description:
          "Inactive categories are hidden from the public website and cannot be selected in new pickup requests. Existing requests keep their saved category and price.",
        confirmLabel: "Deactivate",
        tone: "warning",
      });
      if (!ok) return;
    }
    setBusyId(cat._id);
    try {
      await apiEnvelope(`/api/admin/categories/${cat._id}`, { method: "PATCH", body: { isActive: !cat.isActive } });
      toast.success(cat.isActive ? `"${cat.name}" deactivated` : `"${cat.name}" activated`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (cat: CategoryWithUsage) => {
    if (busyId) return;
    const ok = await confirm({
      title: `Delete "${cat.name}"?`,
      description:
        cat.usageCount > 0
          ? `This category is used by ${cat.usageCount} pickup request(s). It will not be deleted — it will be deactivated instead so historical requests keep their data.`
          : "This category is not used by any request and will be permanently deleted, including its image. This cannot be undone.",
      confirmLabel: cat.usageCount > 0 ? "Deactivate instead" : "Delete category",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(cat._id);
    try {
      const res = await apiEnvelope<DeleteResult>(`/api/admin/categories/${cat._id}`, { method: "DELETE" });
      if (res.data.action === "deactivated") toast.info(res.data.message || "Category deactivated");
      else toast.success(res.data.message || "Category deleted");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = Boolean(search.trim() || status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Waste Categories"
        description="Manage the waste categories customers can request. Prices per kg are saved with each request when it is submitted."
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
            <Plus className="h-4 w-4" /> Add category
          </button>
        }
      />

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search categories</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, description or accepted example…"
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
        <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-40"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-52"
            aria-label="Sort categories"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="btn col-span-2 h-11 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50"
          >
            <RefreshCw className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} /> Refresh
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        {error ? (
          <ErrorState title="Couldn't load categories" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-14 w-16 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
                <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
                <Skeleton className="h-8 w-24 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No categories match your filters"
              description="Try a different search term or status filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatus("");
                  }}
                  className="btn btn-outline btn-sm rounded-full border-line"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={Recycle}
              title="No waste categories yet"
              description="Add your first category with an image and price per kg so customers can start requesting pickups."
              action={
                <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                  <Plus className="h-4 w-4" /> Add category
                </button>
              }
            />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Accepted examples</th>
                    <th className="px-4 py-3 text-right font-semibold">Price / kg</th>
                    <th className="px-4 py-3 font-semibold">Used in</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((cat) => (
                    <tr key={cat._id} className="align-top transition hover:bg-cream/40">
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          <span className="block h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EEF3E4] ring-1 ring-line">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" />
                          </span>
                          <div className="min-w-0 max-w-[280px]">
                            <p className="text-sm font-semibold text-ink">{cat.name}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{cat.description}</p>
                            <p className="mt-1 text-[10px] text-muted">Created {formatDate(cat.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {(cat.acceptedExamples || []).length === 0 ? (
                          <span className="text-xs text-muted">—</span>
                        ) : (
                          <div className="flex max-w-[240px] flex-wrap gap-1.5">
                            {cat.acceptedExamples.slice(0, 3).map((ex) => (
                              <span key={ex} className="rounded-full bg-cream px-2 py-0.5 text-[11px] text-[#3b4a43] ring-1 ring-line">
                                {ex}
                              </span>
                            ))}
                            {cat.acceptedExamples.length > 3 ? (
                              <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-medium text-muted">+{cat.acceptedExamples.length - 3} more</span>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <p className="font-display text-sm font-bold text-ink">{formatTaka(cat.pricePerKg)}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="text-xs font-semibold text-ink">{cat.usageCount ?? 0} request(s)</p>
                        <p className="mt-0.5 text-[11px] text-muted">{(cat.usageCount ?? 0) > 0 ? "Delete → deactivate" : "Safe to delete"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={cat.isActive} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleActive(cat)}
                            disabled={busyId === cat._id}
                            title={cat.isActive ? "Deactivate category" : "Activate category"}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-cream disabled:opacity-50"
                          >
                            {busyId === cat._id ? <Spinner className="h-3 w-3" /> : <Power className="h-3 w-3" />}
                            {cat.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(cat)}
                            disabled={busyId === cat._id}
                            title="Delete category"
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination ? <Pagination pagination={pagination} onPageChange={setPage} /> : null}
          </>
        )}
      </div>

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? `Edit "${editing.name}"` : "Add a waste category"}
        description={
          editing
            ? "Update the category details. Changing the price affects only new requests — existing requests keep their saved price."
            : "Categories need a name, description, price per kg and a cover image before customers can request them."
        }
        size="lg"
        hideClose={saving}
        footer={
          <>
            <button type="button" onClick={closeModal} disabled={saving} className="btn btn-ghost rounded-full">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={saving || uploading}
              className="btn btn-primary gap-2 rounded-full px-5 shadow-none disabled:opacity-60"
            >
              {saving ? <Spinner className="h-4 w-4" /> : editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Image upload */}
          <div>
            <span className="label-text-sm">
              Category image <span className="text-red-500">*</span>
            </span>
            <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-[#EEF3E4] sm:w-44">
                {form.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.image} alt="Category preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted">
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[11px]">No image yet</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-[#0F6B46] hover:bg-emerald-50/50",
                    uploading ? "pointer-events-none opacity-60" : ""
                  )}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      void onPickImage(f);
                    }}
                  />
                  {uploading ? <LoaderCircle className="h-4 w-4 animate-spin text-[#0F6B46]" /> : <ImagePlus className="h-4 w-4 text-[#0F6B46]" />}
                  {uploading ? "Uploading…" : form.image ? "Replace image" : "Upload image"}
                </label>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">JPG, PNG or WebP · up to 5 MB. Uploaded securely to Cloudinary.</p>
                {uploadError ? <p className="mt-1 text-[11px] font-medium text-red-600">{uploadError}</p> : null}
                {formErrors.image ? <p className="mt-1 text-[11px] font-medium text-red-600">{formErrors.image}</p> : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label-text-sm">
                Name <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => patchForm({ name: e.target.value })}
                maxLength={80}
                placeholder="e.g. Plastic Waste"
                className={cn(
                  "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                  formErrors.name ? "border-red-300" : "border-line"
                )}
                aria-invalid={Boolean(formErrors.name)}
              />
              {formErrors.name ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.name}</span> : null}
            </label>
            <label className="block">
              <span className="label-text-sm">
                Price per kg (৳) <span className="text-red-500">*</span>
              </span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={form.pricePerKg}
                onChange={(e) => patchForm({ pricePerKg: e.target.value })}
                placeholder="e.g. 25"
                className={cn(
                  "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                  formErrors.pricePerKg ? "border-red-300" : "border-line"
                )}
                aria-invalid={Boolean(formErrors.pricePerKg)}
              />
              {formErrors.pricePerKg ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.pricePerKg}</span> : null}
            </label>
          </div>

          <label className="block">
            <span className="label-text-sm">
              Description <span className="text-red-500">*</span>
            </span>
            <textarea
              value={form.description}
              onChange={(e) => patchForm({ description: e.target.value })}
              rows={3}
              maxLength={1000}
              placeholder="What belongs in this category and how should customers prepare it?"
              className={cn(
                "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                formErrors.description ? "border-red-300" : "border-line"
              )}
              aria-invalid={Boolean(formErrors.description)}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {formErrors.description ? (
                <span className="text-[11px] font-medium text-red-600">{formErrors.description}</span>
              ) : (
                <span className="text-[11px] text-muted">Shown on the public waste categories page.</span>
              )}
              <span className="text-[11px] text-muted">{form.description.length}/1000</span>
            </div>
          </label>

          <div>
            <label className="block">
              <span className="label-text-sm">
                Accepted examples <span className="font-normal text-muted">(optional, comma or newline separated)</span>
              </span>
              <textarea
                value={form.acceptedExamples}
                onChange={(e) => patchForm({ acceptedExamples: e.target.value })}
                rows={2}
                placeholder="e.g. Plastic bottles, Jerrycans, Plastic bags"
                className={cn(
                  "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                  formErrors.acceptedExamples ? "border-red-300" : "border-line"
                )}
              />
              {formErrors.acceptedExamples ? (
                <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.acceptedExamples}</span>
              ) : null}
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted">Quick add:</span>
              {EXAMPLE_SUGGESTIONS.map((ex) => {
                const current = form.acceptedExamples
                  .split(/[\n,]+/)
                  .map((s) => s.trim().toLowerCase())
                  .filter(Boolean);
                const exists = current.includes(ex.toLowerCase());
                return (
                  <button
                    key={ex}
                    type="button"
                    disabled={exists}
                    onClick={() => {
                      const base = form.acceptedExamples.trim();
                      patchForm({ acceptedExamples: base ? `${base}, ${ex}` : ex });
                    }}
                    className="rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[11px] font-medium text-[#3b4a43] transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/60 disabled:cursor-default disabled:opacity-40"
                  >
                    + {ex}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 px-4 py-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => patchForm({ isActive: e.target.checked })}
              className="checkbox checkbox-sm mt-0.5 rounded-md border-line"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-semibold text-ink">Active category</span>
              <span className="text-muted">Inactive categories are hidden from the public site and cannot be chosen for new pickup requests.</span>
            </span>
          </label>

          {formErrors._submit ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formErrors._submit}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
