"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, Camera, CheckCircle2, ClipboardList, Mail, Phone, ShieldCheck, Trash2, UserRound, Weight } from "lucide-react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/constants";
import { uploadImage, validateImageFile } from "@/lib/upload";
import type { MeProfile, OperatorProfileData } from "@/lib/types";
import { cn, formatDate, formatWeight, initials } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { ErrorState } from "@/components/ui/States";
import { Skeleton, Spinner } from "@/components/ui/Skeleton";
import { ActiveBadge } from "@/components/ui/Badges";

const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;

export function ProfileView({ mode }: { mode: "customer" | "operator" | "admin" }) {
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [stats, setStats] = useState<OperatorProfileData["stats"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (mode === "operator") {
        const data = await api<OperatorProfileData>("/api/operator/profile");
        setProfile(data.user);
        setStats(data.stats);
        setName(data.user.name || "");
        setPhone(data.user.phoneNumber || "");
      } else {
        const data = await api<MeProfile>("/api/me");
        setProfile(data);
        setStats(null);
        setName(data.name || "");
        setPhone(data.phoneNumber || "");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = profile ? name.trim() !== (profile.name || "") || phone.trim() !== (profile.phoneNumber || "") : false;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || saving) return;
    const nextErrors: { name?: string; phone?: string } = {};
    if (name.trim().length < 2) nextErrors.name = "Name must be at least 2 characters.";
    else if (name.trim().length > 80) nextErrors.name = "Name is too long.";
    if (phone.trim() && !PHONE_RE.test(phone.trim())) nextErrors.phone = "Please enter a valid phone number.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload: Record<string, string> = { name: name.trim() };
      if (phone.trim()) payload.phoneNumber = phone.trim();
      const updated = await api<MeProfile>("/api/me", { method: "PATCH", body: payload });
      setProfile((p) => (p ? { ...p, ...updated } : updated));
      setName(updated.name || "");
      setPhone(updated.phoneNumber || "");
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !profile) return;
    const problem = validateImageFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, "profiles");
      const updated = await api<MeProfile>("/api/me", { method: "PATCH", body: { image: uploaded.url } });
      setProfile((p) => (p ? { ...p, image: updated.image } : p));
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async () => {
    if (!profile || removingImage) return;
    setRemovingImage(true);
    try {
      const updated = await api<MeProfile>("/api/me", { method: "PATCH", body: { image: null } });
      setProfile((p) => (p ? { ...p, image: updated.image } : p));
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRemovingImage(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="surface-card p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-4 h-7 w-20" />
            </div>
          ))}
        </div>
        <div className="surface-card p-6">
          <Skeleton className="h-24 w-24 rounded-full" />
          <Skeleton className="mt-6 h-11 w-full" />
          <Skeleton className="mt-4 h-11 w-full" />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="surface-card">
        <ErrorState title="Couldn't load your profile" message={error || "Please try again."} onRetry={() => void load()} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description={
          mode === "operator"
            ? "Manage your operator account details and see your collection impact."
            : mode === "admin"
              ? "Manage your administrator account details and profile photo."
              : "Manage your personal details and profile photo."
        }
      />

      {mode === "operator" && stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Assigned requests" value={stats.assignedRequests} icon={ClipboardList} tone="forest" />
          <StatCard label="Completed requests" value={stats.completedRequests} icon={CheckCircle2} tone="emerald" />
          <StatCard label="Upcoming pickups" value={stats.upcomingPickups} icon={BadgeCheck} tone="amber" />
          <StatCard label="Total waste collected" value={formatWeight(stats.totalCollectedWeight, 1)} icon={Weight} tone="lime" />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Profile card */}
        <div className="surface-card flex flex-col items-center p-6 text-center">
          <div className="relative">
            {profile.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.image} alt={profile.name} className="h-28 w-28 rounded-full object-cover ring-4 ring-cream" />
            ) : (
              <span className="grid h-28 w-28 place-items-center rounded-full bg-forest font-display text-3xl font-bold text-lime-brand ring-4 ring-cream">
                {initials(profile.name)}
              </span>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#0F6B46] text-white shadow-md transition hover:bg-[#0c5638] disabled:opacity-60"
              aria-label="Change profile photo"
            >
              {uploading ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickImage} />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-ink">{profile.name}</h2>
          <p className="mt-0.5 flex items-center justify-center gap-1.5 text-xs text-muted">
            <Mail className="h-3.5 w-3.5" /> {profile.email}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C9F26B]/45 px-3 py-1 text-[11px] font-semibold text-[#0C2B22]">
              <ShieldCheck className="h-3.5 w-3.5" /> {ROLE_LABEL[profile.role] || profile.role}
            </span>
            <ActiveBadge active={profile.isActive !== false} />
          </div>
          <p className="mt-3 text-[11px] text-muted">Member since {formatDate(profile.createdAt)}</p>

          <div className="mt-5 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="btn btn-outline btn-sm h-10 min-h-0 w-full gap-2 rounded-full border-line text-xs"
            >
              {uploading ? <Spinner className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
              {uploading ? "Uploading…" : "Change photo"}
            </button>
            {profile.image ? (
              <button
                type="button"
                onClick={() => void removeImage()}
                disabled={removingImage}
                className="btn btn-ghost btn-sm h-10 min-h-0 w-full gap-2 rounded-full text-xs text-red-600 hover:bg-red-50"
              >
                {removingImage ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />} Remove photo
              </button>
            ) : null}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">JPG, PNG or WebP — up to 5 MB.</p>
        </div>

        {/* Edit form */}
        <div className="space-y-6">
          <form onSubmit={save} className="surface-card p-6" noValidate>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-[#0F6B46]">
                <UserRound className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-ink">Personal information</h2>
                <p className="text-xs text-muted">Keep your contact details up to date for pickup coordination.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label-text-sm">Full name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={cn(
                    "input mt-1.5 h-11 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46]",
                    fieldErrors.name ? "border-red-300" : "border-line"
                  )}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name ? <span className="mt-1.5 block text-xs font-medium text-red-600">{fieldErrors.name}</span> : null}
              </label>

              <label className="block">
                <span className="label-text-sm">Phone number</span>
                <span className="relative mt-1.5 block">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className={cn(
                      "input h-11 w-full rounded-xl bg-white pl-10 text-sm outline-none transition focus:border-[#0F6B46]",
                      fieldErrors.phone ? "border-red-300" : "border-line"
                    )}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                </span>
                {fieldErrors.phone ? <span className="mt-1.5 block text-xs font-medium text-red-600">{fieldErrors.phone}</span> : null}
              </label>

              <label className="block sm:col-span-2">
                <span className="label-text-sm">Email address</span>
                <span className="relative mt-1.5 block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    value={profile.email}
                    readOnly
                    disabled
                    className="input h-11 w-full cursor-not-allowed rounded-xl border-line bg-cream pl-10 text-sm text-muted"
                  />
                </span>
                <span className="mt-1.5 block text-[11px] text-muted">
                  Your sign-in email cannot be changed here. Role and account status are managed by SmartWaste.
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-5">
              <button
                type="button"
                onClick={() => {
                  setName(profile.name || "");
                  setPhone(profile.phoneNumber || "");
                  setFieldErrors({});
                }}
                disabled={!dirty || saving}
                className="btn btn-ghost rounded-full text-sm disabled:opacity-40"
              >
                Reset
              </button>
              <button type="submit" disabled={!dirty || saving} className="btn btn-primary min-w-[140px] gap-2 rounded-full text-sm shadow-none disabled:opacity-50">
                {saving ? (
                  <>
                    <Spinner className="h-4 w-4" /> Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </button>
            </div>
          </form>

          <div className="surface-card p-6">
            <h2 className="font-display text-base font-semibold text-ink">Account &amp; security</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <span>
                  <span className="font-medium text-ink">Role:</span> {ROLE_LABEL[profile.role] || profile.role} — roles are assigned by
                  SmartWaste and cannot be changed from your profile.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <span>
                  <span className="font-medium text-ink">Access:</span> every request you make is verified with your signed-in session,
                  so your data is only visible to you and the SmartWaste team.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                <span>
                  <span className="font-medium text-ink">Need to change your password or email?</span> Please contact a SmartWaste
                  administrator for assistance.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
