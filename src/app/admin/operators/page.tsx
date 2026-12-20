"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCopy,
  Eye,
  EyeOff,
  Info,
  Mail,
  Pencil,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Modal } from "@/components/ui/Modal";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ActiveBadge, RequestStatusBadge } from "@/components/ui/Badges";
import { api, apiEnvelope, getErrorMessage } from "@/lib/api";
import { useDebouncedValue } from "@/lib/hooks";
import type { OperatorDetailData, OperatorRow, Pagination as PaginationMeta } from "@/lib/types";
import { buildQuery, cn, formatDate, formatDateTime, formatTaka, formatWeight, personOf, timeAgo } from "@/lib/utils";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name A → Z" },
  { value: "name_desc", label: "Name Z → A" },
  { value: "assigned_high", label: "Most assigned requests" },
];

interface OperatorForm {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
  isActive: boolean;
}

const EMPTY_CREATE: OperatorForm = { name: "", email: "", password: "", phoneNumber: "", isActive: true };

interface CreatedCredentials {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
}

interface DeleteResult {
  action: "deleted" | "deactivated";
  operator: OperatorRow | null;
  message: string;
}

/** Cryptographically random temporary password with at least one letter and one digit. */
function generatePassword(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "@#$%&*!";
  const all = letters + digits + symbols;
  const bytes = new Uint32Array(12);
  if (typeof window !== "undefined" && window.crypto) window.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 1e9);
  let out = "";
  for (let i = 0; i < 12; i++) out += all[bytes[i] % all.length];
  // Guarantee at least one letter and one digit at fixed positions
  return `${letters[bytes[0] % letters.length]}${digits[bytes[1] % digits.length]}${out.slice(0, 8)}`;
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Couldn't copy — please select and copy manually.");
  }
}

export default function AdminOperatorsPage() {
  const confirm = useConfirm();
  const [items, setItems] = useState<OperatorRow[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search, 350);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OperatorRow | null>(null);
  const [form, setForm] = useState<OperatorForm>(EMPTY_CREATE);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Created credentials dialog
  const [credentials, setCredentials] = useState<CreatedCredentials | null>(null);

  // Details modal
  const [detail, setDetail] = useState<OperatorDetailData | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const q = buildQuery({ page, limit: 8, search: debouncedSearch.trim(), status, sort });
      const res = await apiEnvelope<OperatorRow[]>(`/api/admin/operators${q}`);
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
    setForm(EMPTY_CREATE);
    setFormErrors({});
    setShowPassword(false);
    setFormOpen(true);
  };

  const openEdit = (op: OperatorRow) => {
    setEditing(op);
    setForm({ name: op.name, email: op.email, password: "", phoneNumber: op.phoneNumber || "", isActive: op.isActive });
    setFormErrors({});
    setShowPassword(false);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
  };

  const patchForm = (patch: Partial<OperatorForm>) => {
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
    const email = form.email.trim().toLowerCase();
    const phone = form.phoneNumber.trim();
    if (name.length < 2) errs.name = "Name must be at least 2 characters.";
    else if (name.length > 80) errs.name = "Name must be 80 characters or fewer.";
    if (!editing) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Enter a valid email address.";
      if (form.password.length < 8) errs.password = "Temporary password must be at least 8 characters.";
      else if (form.password.length > 72) errs.password = "Password is too long (max 72 characters).";
      else if (!/[A-Za-z]/.test(form.password)) errs.password = "Password must contain at least one letter.";
      else if (!/[0-9]/.test(form.password)) errs.password = "Password must contain at least one number.";
    }
    if (!editing && !phone) errs.phoneNumber = "Phone number is required.";
    else if (phone && !/^[0-9+\-\s()]{6,20}$/.test(phone)) errs.phoneNumber = "Enter a valid phone number (6–20 digits, may include + - ( )).";
    return errs;
  };

  const submitForm = async () => {
    if (saving) return;
    const errs = validateForm();
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          name: form.name.trim(),
          phoneNumber: form.phoneNumber.trim(),
          isActive: form.isActive,
        };
        await apiEnvelope(`/api/admin/operators/${editing.id}`, { method: "PATCH", body: payload });
        toast.success(form.isActive ? "Operator updated" : "Operator updated and deactivated");
        setFormOpen(false);
      } else {
        const created = await api<OperatorRow & { message?: string }>("/api/admin/operators", {
          method: "POST",
          body: {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
            phoneNumber: form.phoneNumber.trim(),
            isActive: form.isActive,
          },
        });
        setFormOpen(false);
        setCredentials({
          name: created.name || form.name.trim(),
          email: created.email || form.email.trim().toLowerCase(),
          password: form.password,
          phoneNumber: form.phoneNumber.trim(),
        });
        toast.success("Operator account created");
      }
      await load();
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(msg);
      setFormErrors({ _submit: msg });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (op: OperatorRow) => {
    if (busyId) return;
    if (op.isActive) {
      const ok = await confirm({
        title: `Deactivate ${op.name}?`,
        description:
          "A deactivated operator can no longer sign in or access the platform. Their assigned requests and history are kept, and you can reactivate the account at any time. Requests can only be assigned to active operators.",
        confirmLabel: "Deactivate operator",
        tone: "warning",
      });
      if (!ok) return;
    }
    setBusyId(op.id);
    try {
      await apiEnvelope(`/api/admin/operators/${op.id}`, { method: "PATCH", body: { isActive: !op.isActive } });
      toast.success(op.isActive ? `${op.name} deactivated` : `${op.name} activated`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (op: OperatorRow) => {
    if (busyId) return;
    const hasHistory = (op.totalAssigned || 0) > 0;
    const ok = await confirm({
      title: `Delete ${op.name}?`,
      description: hasHistory
        ? `${op.name} has ${op.totalAssigned} assigned request(s) in the history. The account will not be deleted — it will be deactivated instead so request history stays intact.`
        : "This operator has no assigned requests. The account, login credentials and sessions will be permanently deleted. This cannot be undone.",
      confirmLabel: hasHistory ? "Deactivate instead" : "Delete operator",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(op.id);
    try {
      const res = await apiEnvelope<DeleteResult>(`/api/admin/operators/${op.id}`, { method: "DELETE" });
      if (res.data.action === "deactivated") toast.info(res.data.message || "Operator deactivated");
      else toast.success(res.data.message || "Operator deleted");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const openDetail = async (op: OperatorRow) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const data = await api<OperatorDetailData>(`/api/admin/operators/${op.id}`);
      setDetail(data);
    } catch (err) {
      setDetailError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const hasFilters = Boolean(search.trim() || status);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operators"
        description="Only administrators can create operator accounts. Operators can only access requests assigned to them — they never see other operators' work."
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
            <Plus className="h-4 w-4" /> Add operator
          </button>
        }
      />

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search operators</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or phone number…"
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
            className="select h-11 w-full rounded-full border-line bg-cream/50 text-sm outline-none focus:border-[#0F6B46] sm:w-56"
            aria-label="Sort operators"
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
          <ErrorState title="Couldn't load operators" message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="divide-y divide-line/70">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="h-11 w-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
                <Skeleton className="h-8 w-28 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="No operators match your filters"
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
              icon={Users}
              title="No operators yet"
              description="Create operator accounts so you can assign approved pickup requests to them."
              action={
                <button type="button" onClick={openCreate} className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none">
                  <Plus className="h-4 w-4" /> Add operator
                </button>
              }
            />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-cream/50 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <th className="px-5 py-3 font-semibold">Operator</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Workload</th>
                    <th className="px-4 py-3 font-semibold">Joined</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((op) => (
                    <tr key={op.id} className="align-top transition hover:bg-cream/40">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {op.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={op.image} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                          ) : (
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-lime-brand">
                              {op.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void openDetail(op)}
                              className="block max-w-[200px] truncate text-left text-sm font-semibold text-ink hover:text-[#0F6B46] hover:underline"
                            >
                              {op.name}
                            </button>
                            <p className="mt-0.5 truncate text-[11px] text-muted">{op.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <p className="inline-flex items-center gap-1.5 text-ink">
                          <Phone className="h-3 w-3 text-muted" /> {op.phoneNumber || <span className="text-muted">No phone</span>}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded-full bg-cream px-2 py-0.5 font-semibold text-ink ring-1 ring-line">{op.totalAssigned} total</span>
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">{op.activeAssigned} active</span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">{op.completedAssigned} done</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-muted">{formatDate(op.createdAt)}</td>
                      <td className="px-4 py-4">
                        <ActiveBadge active={op.isActive} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openDetail(op)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            View <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(op)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleActive(op)}
                            disabled={busyId === op.id}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-cream disabled:opacity-50"
                          >
                            {busyId === op.id ? <Spinner className="h-3 w-3" /> : <Power className="h-3 w-3" />}
                            {op.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(op)}
                            disabled={busyId === op.id}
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

      {/* Create / edit modal */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? `Edit ${editing.name}` : "Add an operator"}
        description={
          editing
            ? "Update the operator's profile or account status. Their email address and role cannot be changed here."
            : "The operator signs in on the same login page with this email and temporary password. Share the credentials securely."
        }
        size="md"
        hideClose={saving}
        footer={
          <>
            <button type="button" onClick={closeForm} disabled={saving} className="btn btn-ghost rounded-full">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submitForm()}
              disabled={saving}
              className="btn btn-primary gap-2 rounded-full px-5 shadow-none disabled:opacity-60"
            >
              {saving ? <Spinner className="h-4 w-4" /> : editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {saving ? "Saving…" : editing ? "Save changes" : "Create operator"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="label-text-sm">
              Full name <span className="text-red-500">*</span>
            </span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => patchForm({ name: e.target.value })}
              maxLength={80}
              placeholder="e.g. Rahim Uddin"
              className={cn(
                "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                formErrors.name ? "border-red-300" : "border-line"
              )}
            />
            {formErrors.name ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.name}</span> : null}
          </label>

          <label className="block">
            <span className="label-text-sm">
              Email address <span className="text-red-500">*</span>
            </span>
            <span className="relative mt-1.5 block">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => patchForm({ email: e.target.value })}
                disabled={Boolean(editing)}
                placeholder="operator@smartwaste.com"
                className={cn(
                  "input h-11 w-full rounded-xl bg-white pl-10 text-sm outline-none transition focus:border-[#0F6B46] disabled:bg-cream disabled:text-muted",
                  formErrors.email ? "border-red-300" : "border-line"
                )}
              />
            </span>
            {editing ? (
              <span className="mt-1 block text-[11px] text-muted">Email is used to sign in and cannot be changed.</span>
            ) : null}
            {formErrors.email ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.email}</span> : null}
          </label>

          {!editing ? (
            <label className="block">
              <span className="label-text-sm">
                Temporary password <span className="text-red-500">*</span>
              </span>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="relative block flex-1">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => patchForm({ password: e.target.value })}
                    maxLength={72}
                    autoComplete="new-password"
                    placeholder="At least 8 characters with a letter & number"
                    className={cn(
                      "input h-11 w-full rounded-xl bg-white pr-10 text-sm outline-none transition focus:border-[#0F6B46]",
                      formErrors.password ? "border-red-300" : "border-line"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    patchForm({ password: generatePassword() });
                    setShowPassword(true);
                  }}
                  className="btn h-11 min-h-0 shrink-0 gap-1.5 rounded-xl border border-line bg-white px-3.5 text-xs text-ink shadow-none hover:bg-cream"
                >
                  Generate
                </button>
              </div>
              {formErrors.password ? (
                <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.password}</span>
              ) : (
                <span className="mt-1 block text-[11px] text-muted">8–72 characters, at least one letter and one number.</span>
              )}
            </label>
          ) : null}

          <label className="block">
            <span className="label-text-sm">
              Phone number <span className="font-normal text-muted">({editing ? "optional" : "required"})</span>
            </span>
            <span className="relative mt-1.5 block">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="tel"
                value={form.phoneNumber}
                onChange={(e) => patchForm({ phoneNumber: e.target.value })}
                maxLength={20}
                placeholder="+8801XXXXXXXXX"
                className={cn(
                  "input h-11 w-full rounded-xl bg-white pl-10 text-sm outline-none transition focus:border-[#0F6B46]",
                  formErrors.phoneNumber ? "border-red-300" : "border-line"
                )}
              />
            </span>
            {formErrors.phoneNumber ? <span className="mt-1 block text-[11px] font-medium text-red-600">{formErrors.phoneNumber}</span> : null}
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-cream/40 px-4 py-3">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => patchForm({ isActive: e.target.checked })}
              className="checkbox checkbox-sm mt-0.5 rounded-md border-line"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-semibold text-ink">Active account</span>
              <span className="text-muted">Inactive operators cannot sign in and cannot be assigned to new requests.</span>
            </span>
          </label>

          {formErrors._submit ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formErrors._submit}
            </div>
          ) : null}
        </div>
      </Modal>

      {/* Credentials dialog after creation */}
      <Modal
        open={credentials !== null}
        onClose={() => setCredentials(null)}
        title="Operator account created"
        description="Save these credentials now — the temporary password is not shown again."
        size="md"
        footer={
          credentials ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const text = `SmartWaste operator account\nLogin: ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${credentials.email}\nTemporary password: ${credentials.password}`;
                  void copyText(text, "Credentials");
                }}
                className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream"
              >
                <ClipboardCopy className="h-3.5 w-3.5" /> Copy all
              </button>
              <button type="button" onClick={() => setCredentials(null)} className="btn btn-primary h-10 min-h-0 rounded-full px-5 text-sm shadow-none">
                Done
              </button>
            </>
          ) : null
        }
      >
        {credentials ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-relaxed text-[#2c4a3d]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
              <span>
                Share these credentials with <span className="font-semibold">{credentials.name}</span> through a secure channel. They can change
                their name, phone and photo from the operator profile page after signing in.
              </span>
            </div>
            {[
              { label: "Role", value: "Operator" },
              { label: "Email", value: credentials.email },
              { label: "Temporary password", value: credentials.password },
              { label: "Phone number", value: credentials.phoneNumber || "—" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{row.label}</p>
                  <p className="mt-0.5 break-all font-mono text-sm font-semibold text-ink">{row.value}</p>
                </div>
                {row.value !== "—" ? (
                  <button
                    type="button"
                    onClick={() => void copyText(row.value, row.label)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-white text-muted transition hover:border-[#0F6B46]/40 hover:text-[#0F6B46]"
                    aria-label={`Copy ${row.label}`}
                  >
                    <ClipboardCopy className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-muted">
              The operator signs in at <span className="font-mono text-ink">/login</span> with this email and password. Only administrators can
              create operator accounts or change roles.
            </p>
          </div>
        ) : null}
      </Modal>

      {/* Operator details modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? detail.operator.name : "Operator details"}
        description={detail ? detail.operator.email : "Loading operator profile…"}
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setDetailOpen(false)} className="btn btn-ghost rounded-full">
              Close
            </button>
            {detail ? (
              <button
                type="button"
                onClick={() => {
                  const op = items.find((i) => i.id === detail.operator.id);
                  setDetailOpen(false);
                  if (op) openEdit(op);
                }}
                className="btn btn-primary gap-2 rounded-full px-5 shadow-none"
              >
                <Pencil className="h-4 w-4" /> Edit operator
              </button>
            ) : null}
          </>
        }
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        ) : detailError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {detailError}
          </div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-cream/50 px-4 py-3">
              {detail.operator.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.operator.image} alt="" className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span className="grid h-12 w-12 place-items-center rounded-full bg-forest text-base font-bold text-lime-brand">
                  {detail.operator.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{detail.operator.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {detail.operator.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {detail.operator.phoneNumber || "No phone"}
                  </span>
                </p>
              </div>
              <ActiveBadge active={detail.operator.isActive} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-line bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Total assigned</p>
                <p className="mt-0.5 font-display text-xl font-bold text-ink">{detail.stats.totalAssigned}</p>
              </div>
              <div className="rounded-2xl border border-line bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Active now</p>
                <p className="mt-0.5 font-display text-xl font-bold text-amber-700">{detail.stats.activeAssigned}</p>
              </div>
              <div className="rounded-2xl border border-line bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Completed</p>
                <p className="mt-0.5 font-display text-xl font-bold text-[#0F6B46]">{detail.stats.completed}</p>
              </div>
              <div className="rounded-2xl border border-line bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-muted">Weight collected</p>
                <p className="mt-0.5 font-display text-xl font-bold text-ink">{formatWeight(detail.stats.totalCollectedWeight, 1)}</p>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-ink">Recent assigned requests</h3>
                <span className="text-[11px] text-muted">Joined {formatDate(detail.operator.createdAt)}</span>
              </div>
              {detail.requests.length === 0 ? (
                <p className="flex items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-6 text-xs text-muted">
                  <Info className="h-4 w-4" /> This operator has not been assigned any requests yet.
                </p>
              ) : (
                <ul className="divide-y divide-line/70 rounded-2xl border border-line">
                  {detail.requests.map((r) => {
                    const customer = personOf(r.customer);
                    return (
                      <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-ink">{r.requestNumber}</span>
                            <RequestStatusBadge status={r.status} />
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {customer?.name || "Customer"} · {formatTaka(r.finalFee ?? r.estimatedFee)} · updated{" "}
                            {timeAgo(r.updatedAt || r.createdAt)}
                          </p>
                        </div>
                        <Link
                          href={`/admin/requests/${r._id}`}
                          onClick={() => setDetailOpen(false)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B46] hover:underline"
                        >
                          Open <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
