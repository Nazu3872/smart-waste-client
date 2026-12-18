import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import type { PaymentRecordStatus, PaymentStatus, RecyclingStatus, RequestStatus } from "./types";
import {
  PAYMENT_RECORD_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  RECYCLING_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
} from "./constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTaka(value: number | undefined | null, decimals = 2): string {
  const n = Number(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return `৳${safe.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function formatNumber(value: number | undefined | null, decimals = 2): string {
  const n = Number(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

export function formatWeight(value: number | undefined | null, decimals = 2): string {
  return `${formatNumber(value, decimals)} kg`;
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "dd MMM yyyy");
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "dd MMM yyyy, hh:mm a");
}

export function formatTime(value?: string | Date | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return format(d, "hh:mm a");
}

/** Converts a Date/ISO string into the `YYYY-MM-DD` value used by <input type="date">. */
export function toDateInput(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return format(d, "yyyy-MM-dd");
}

export function todayInput(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function timeAgo(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, { addSuffix: true });
}

export function initials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function truncate(text: string | undefined | null, max = 90): string {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.set(key, String(value));
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// ── Badge tones ────────────────────────────────────────────
export function requestTone(status: RequestStatus | string): string {
  switch (status) {
    case "REQUESTED":
      return "bg-sky-50 text-sky-700 ring-sky-200";
    case "APPROVED":
      return "bg-indigo-50 text-indigo-700 ring-indigo-200";
    case "SCHEDULED":
      return "bg-amber-50 text-amber-800 ring-amber-200";
    case "COLLECTED":
      return "bg-teal-50 text-teal-700 ring-teal-200";
    case "AWAITING_PAYMENT":
      return "bg-orange-50 text-orange-700 ring-orange-200";
    case "PAID":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "COMPLETED":
      return "bg-[#0C2B22] text-[#C9F26B] ring-[#0C2B22]";
    case "REJECTED":
      return "bg-red-50 text-red-700 ring-red-200";
    case "CANCELLED":
      return "bg-stone-100 text-stone-600 ring-stone-200";
    default:
      return "bg-stone-100 text-stone-600 ring-stone-200";
  }
}

export function paymentTone(status: PaymentStatus | PaymentRecordStatus | string): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "PENDING":
      return "bg-amber-50 text-amber-800 ring-amber-200";
    case "FAILED":
      return "bg-red-50 text-red-700 ring-red-200";
    case "CANCELLED":
      return "bg-stone-100 text-stone-600 ring-stone-200";
    case "UNPAID":
      return "bg-stone-100 text-stone-600 ring-stone-200";
    default:
      return "bg-stone-100 text-stone-600 ring-stone-200";
  }
}

export function recyclingTone(status: RecyclingStatus | string): string {
  return status === "PROCESSED"
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : "bg-amber-50 text-amber-800 ring-amber-200";
}

export function requestStatusLabel(status: string): string {
  return REQUEST_STATUS_LABELS[status as RequestStatus] ?? status;
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status as PaymentStatus] ?? status;
}

export function paymentRecordStatusLabel(status: string): string {
  return PAYMENT_RECORD_STATUS_LABELS[status as PaymentRecordStatus] ?? status;
}

export function recyclingStatusLabel(status: string): string {
  return RECYCLING_STATUS_LABELS[status as RecyclingStatus] ?? status;
}

/** Extracts a display name/id from an id-or-populated-object field. */
export function refName(value: unknown, fallback = "—"): string {
  if (!value) return fallback;
  if (typeof value === "string") return fallback === "—" ? value : fallback;
  if (typeof value === "object" && "name" in (value as Record<string, unknown>)) {
    return String((value as { name?: string }).name || fallback);
  }
  return fallback;
}

export function refId(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "_id" in (value as Record<string, unknown>)) {
    return String((value as { _id?: string })._id || "");
  }
  return "";
}

export function personOf(value: unknown): { _id: string; name: string; email?: string; phoneNumber?: string; image?: string | null } | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!v.name && !v.email) return null;
  return {
    _id: String(v._id ?? ""),
    name: String(v.name ?? "—"),
    email: v.email ? String(v.email) : undefined,
    phoneNumber: v.phoneNumber ? String(v.phoneNumber) : undefined,
    image: (v.image as string | null | undefined) ?? null,
  };
}
