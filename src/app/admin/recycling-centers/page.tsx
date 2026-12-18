"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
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
import type { CenterWithUsage, Pagination as PaginationMeta } from "@/lib/types";
import { buildQuery, cn, formatDate } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name A → Z" },
];

interface FormState {
  name: string;
  city: string;
  description: string;
  isActive: boolean;
}

const EMPTY_FORM: FormState = { name: "", city: "", description: "", isActive: true };

export default function AdminRecyclingCentersPage() {
  const confirm = useConfirm();
  const [items, setItems] = useState<CenterWithUsage[]>([]);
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
  const [editing, setEditing] = useState<CenterWithUsage | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), status, sort });
      const res = await apiEnvelope<CenterWithUsage[]>(`/api/admin/recycling-centers${q}`);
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
    setModalOpen(true);
  };

  const openEdit = (center: CenterWithUsage) => {
    setEditing(center);
    setForm({
      name: center.name,
      city: center.city || "",
      description: center.description || "",
      isActive: center.isActive,
    });
    setFormErrors({});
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

  const validateForm = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    const name = form.name.trim();
    const city = form.city.trim();
    const description = form.description.trim();
    if (name.length < 2) errs.name = "Center name must be at least 2 characters.";
    else if (name.length > 120) errs.name = "Center name must be 120 characters or fewer.";
    if (city.length > 100) errs.city = "City must be 100 characters or fewer.";
    if (description.length > 500) errs.description = "Description must be 500 characters or fewer.";
    return errs;
  };

  const submit = async () => {
    if (saving) return;
    const errs = validateForm();
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      name: form.name.trim(),
      city: form.city.trim(),
      description: form.description.trim(),
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editing) {
        await apiEnvelope(`/api/admin/recycling-centers/${editing._id}`, { method: "PATCH", body: payload });
        toast.success(`"${payload.name}" updated`);
      } else {
        await apiEnvelope("/api/admin/recycling-centers", { method: "POST", body: payload });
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

  const toggleActive = async (center: CenterWithUsage) => {
    if (busyId) return;
    if (center.isActive) {
      const ok = await confirm({
        title: `Deactivate "${center.name}"?`,
        description:
          "Inactive recycling centers are hidden from operators when they record processed recycling items. Existing recycling records keep their saved center.",
        confirmLabel: "Deactivate center",
        tone: "warning",
      });
      if (!ok) return;
    }
    setBusyId(center._id);
    try {
      await apiEnvelope(`/api/admin/recycling-centers/${center._id}`, { method: "PATCH", body: { isActive: !center.isActive } });
      toast.success(center.isActive ? `"${center.name}" deactivated` : `"${center.name}" activated`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (center: CenterWithUsage) => {
    if (busyId) return;
    const used = (center.usageCount || 0) > 0;
    const ok = await confirm({
      title: `Delete "${center.name}"?`,
      description: used
        ? `This center is referenced by ${center.usageCount} recycling record(s), so it cannot be deleted. Delete will be rejected — deactivate it instead to hide it from operators.`
        : "This recycling center is not referenced by any recycling record and will be permanently deleted. This cannot be undone.",
      confirmLabel: used ? "Try to delete" : "Delete center",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(center._id);
    try {
      const res = await apiEnvelope<{ action: string; center: null; message: string }>(
        `/api/admin/recycling-centers/${center._id}`,
        { method: "DELETE" }
      );
      toast.success(res.data.message || "Recycling center deleted");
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
        title="Recycling Centers"
        description="Partner centers where operators send processed recycling. Centers used by recycling records cannot be deleted — deactivate them instead."
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
            <Plus className="h-4 w-4" /> Add center
          </button>
        }
      />

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search recycling centers</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by center name, city or description…"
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
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-48"
            aria-label="Sort recycling centers"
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
          <ErrorState title="Couldn't load recycling centers" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-11 w-11 rounded-xl" />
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
              title="No recycling centers match your filters"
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
              icon={Building2}
              title="No recycling centers yet"
              description="Add the partner recycling centers where operators send processed materials so they can mark items as processed."
              action={
                <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                  <Plus className="h-4 w-4" /> Add center
                </button>
              }
            />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Center</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Used in</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((center) => (
                    <tr key={center._id} className="align-top transition hover:bg-cream/40">
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                            <Building2 className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">{center.name}</p>
                            <p className="mt-0.5 text-xs text-muted">{center.city || "No city specified"}</p>
                            <p className="mt-1 text-[10px] text-muted">Created {formatDate(center.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="max-w-[280px] text-xs leading-relaxed text-muted">
                          {center.description ? center.description : <span className="text-muted">—</span>}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <p className="text-xs font-semibold text-ink">{center.usageCount ?? 0} recycling record(s)</p>
                        <p className={cn("mt-0.5 text-[11px]", (center.usageCount ?? 0) > 0 ? "text-amber-700" : "text-muted")}>
                          {(center.usageCount ?? 0) > 0 ? "Used — delete blocked, deactivate instead" : "Unused — safe to delete"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={center.isActive} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(center)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleActive(center)}
                            disabled={busyId === center._id}
                            title={center.isActive ? "Deactivate center" : "Activate center"}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-cream disabled:opacity-50"
                          >
                            {busyId === center._id ? <Spinner className="h-3 w-3" /> : <Power className="h-3 w-3" />}
                            {center.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(center)}
                            disabled={busyId === center._id}
                            title="Delete recycling center"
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
        title={editing ? `Edit "${editing.name}"` : "Add a recycling center"}
        description={
          editing
            ? "Update the center details. Existing recycling records keep the center saved with them."
            : "Operators choose an active center when they mark a recycled item as processed."
        }
        size="md"
        hideClose={saving}
        footer={
          <>
            <button type="button" onClick={closeModal} disabled={saving} className="btn btn-ghost rounded-full">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={saving}
              className="btn btn-primary gap-2 rounded-full px-5 shadow-none disabled:opacity-60"
            >
              {saving ? <Spinner className="h-4 w-4" /> : editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? "Saving…" : editing ? "Save changes" : "Create center"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label-text-sm">
                Center name <span className="text-red-500">*</span>
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => patchForm({ name: e.target.value })}
                maxLength={120}
                placeholder="e.g. GreenCycle Recycling Hub"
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
                City <span className="font-normal text-muted">(optional)</span>
              </span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => patchForm({ city: e.target.value })}
                maxLength={100}
                placeholder="e.g. Dhaka"
                className={cn(
                  "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                  formErrors.city ? "border-red-300" : "border-line"
                )}
                aria-invalid={Boolean(formErrors.city)}
              />
              {formErrors.city ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.city}</span> : null}
            </label>
          </div>

          <label className="block">
            <span className="label-text-sm">
              Description <span className="font-normal text-muted">(optional)</span>
            </span>
            <textarea
              value={form.description}
              onChange={(e) => patchForm({ description: e.target.value })}
              rows={3}
              maxLength={500}
              placeholder="What materials does this center process? e.g. Plastics, paper, glass and metal."
              className={cn(
                "textarea mt-1.5 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                formErrors.description ? "border-red-300" : "border-line"
              )}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {formErrors.description ? (
                <span className="text-[11px] font-medium text-red-600">{formErrors.description}</span>
              ) : (
                <span className="text-[11px] text-muted">Shown to operators in the recycling form.</span>
              )}
              <span className="text-[11px] text-muted">{form.description.length}/500</span>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 px-4 py-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => patchForm({ isActive: e.target.checked })}
              className="checkbox checkbox-sm mt-0.5 rounded-md border-line"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-semibold text-ink">Active center</span>
              <span className="text-muted">
                Inactive centers are hidden from operators when marking items as processed. Existing recycling records are not affected.
              </span>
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
