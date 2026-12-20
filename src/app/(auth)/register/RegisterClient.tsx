"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "sonner";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { clearApiToken, getErrorMessage } from "@/lib/api";
import { oauthCallback, safeRoleRedirect } from "@/lib/redirect";
import { Spinner } from "@/components/ui/Skeleton";

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;

export default function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { data: session, isPending } = authClient.useSession();
  const signedInUser = session?.user as SessionUser | undefined;
  const activeSessionUser = signedInUser && signedInUser.isActive !== false ? signedInUser : undefined;

  // Signed-in users who open /register are sent to their role dashboard instead
  // of seeing the customer sign-up form again.
  useEffect(() => {
    if (isPending || !activeSessionUser) return;
    router.replace(safeRoleRedirect(redirectParam, activeSessionUser.role));
  }, [isPending, activeSessionUser, redirectParam, router]);

  const [form, setForm] = useState({ name: "", email: "", phoneNumber: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const update = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phoneNumber.trim();
    if (name.length < 2) next.name = "Name must be at least 2 characters.";
    else if (name.length > 80) next.name = "Name is too long.";
    if (!EMAIL_RE.test(email)) next.email = "Please enter a valid email address.";
    if (!phone) next.phoneNumber = "Phone number is required.";
    else if (!PHONE_RE.test(phone)) next.phoneNumber = "Please enter a valid phone number.";
    if (form.password.length < 8) next.password = "Password must be at least 8 characters.";
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) next.password = "Password must include at least one letter and one number.";
    if (!form.confirmPassword) next.confirmPassword = "Please confirm your password.";
    else if (form.password !== form.confirmPassword) next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { error } = await authClient.signUp.email({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phoneNumber: form.phoneNumber.trim(),
      });
      if (error) {
        toast.error(error.message || "Could not create your account. Please check your details and try again.");
        setSubmitting(false);
        return;
      }
      clearApiToken();
      toast.success("Welcome to SmartWaste! Your customer account is ready.");
      router.replace(safeRoleRedirect(redirectParam, "customer"));
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const google = async () => {
    if (!GOOGLE_ENABLED) {
      toast.info("Google sign-in is not configured on this deployment yet. Please register with email and password.");
      return;
    }
    setGoogleLoading(true);
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: oauthCallback(redirectParam) });
      if (error) {
        toast.error(error.message || "Could not start Google sign-up. Please try again.");
        setGoogleLoading(false);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setGoogleLoading(false);
    }
  };

  const fieldClass = (key: string) =>
    `input h-12 w-full rounded-xl bg-white text-sm outline-none transition focus:border-[#0F6B46] ${
      errors[key] ? "border-red-300 focus:border-red-400" : "border-line"
    }`;

  if (isPending || activeSessionUser) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
        <Spinner className="h-7 w-7 text-[#0F6B46]" />
        <p className="text-sm font-medium text-muted">
          {activeSessionUser ? "You are already signed in — taking you to your dashboard…" : "Checking your session…"}
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-[2rem] font-bold leading-tight tracking-tight text-ink">Create your account</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign up as a customer to book waste pickups, pay securely and track recycling. It takes less than a minute.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        {formError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        ) : null}

        <label className="block">
          <span className="label-text-sm">Full name</span>
          <span className="relative mt-1.5 block">
            <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="e.g. Nusrat Jahan"
              className={`${fieldClass("name")} pl-11`}
              aria-invalid={Boolean(errors.name)}
              required
            />
          </span>
          {errors.name ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.name}</span> : null}
        </label>

        <label className="block">
          <span className="label-text-sm">Email address</span>
          <span className="relative mt-1.5 block">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="you@example.com"
              className={`${fieldClass("email")} pl-11`}
              aria-invalid={Boolean(errors.email)}
              required
            />
          </span>
          {errors.email ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.email}</span> : null}
        </label>

        <label className="block">
          <span className="label-text-sm">Phone number</span>
          <span className="relative mt-1.5 block">
            <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="tel"
              autoComplete="tel"
              value={form.phoneNumber}
              onChange={(e) => update("phoneNumber", e.target.value)}
              placeholder="+880 17XX-XXXXXX"
              className={`${fieldClass("phoneNumber")} pl-11`}
              aria-invalid={Boolean(errors.phoneNumber)}
              required
            />
          </span>
          {errors.phoneNumber ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.phoneNumber}</span> : null}
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label-text-sm">Password</span>
            <span className="relative mt-1.5 block">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="Min. 8 characters"
                className={`${fieldClass("password")} pl-11 pr-11`}
                aria-invalid={Boolean(errors.password)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-cream hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
            {errors.password ? <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.password}</span> : null}
          </label>

          <label className="block">
            <span className="label-text-sm">Confirm password</span>
            <span className="relative mt-1.5 block">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
                placeholder="Repeat password"
                className={`${fieldClass("confirmPassword")} pl-11`}
                aria-invalid={Boolean(errors.confirmPassword)}
                required
              />
            </span>
            {errors.confirmPassword ? (
              <span className="mt-1.5 block text-xs font-medium text-red-600">{errors.confirmPassword}</span>
            ) : null}
          </label>
        </div>
        <p className="-mt-1 text-[11px] leading-relaxed text-muted">
          Use at least 8 characters with a mix of letters and numbers.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary mt-1 h-12 min-h-0 w-full gap-2 rounded-full text-sm font-semibold shadow-lg shadow-emerald-900/15"
        >
          {submitting ? (
            <>
              <Spinner className="h-4 w-4" /> Creating your account…
            </>
          ) : (
            <>
              Create customer account <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs font-medium text-muted">or sign up with</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <button
        type="button"
        onClick={() => void google()}
        disabled={googleLoading}
        className="btn h-12 min-h-0 w-full gap-3 rounded-full border border-line bg-white text-sm font-medium text-ink shadow-none hover:bg-cream"
      >
        {googleLoading ? (
          <Spinner className="h-4 w-4" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.8Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.28a12 12 0 0 0 0 10.76l4.01-3.1Z" />
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
          </svg>
        )}
        Continue with Google
      </button>

      <p className="mt-6 rounded-2xl border border-line bg-white px-4 py-3 text-[11px] leading-relaxed text-muted">
        <span className="font-semibold text-ink">A note on roles:</span> public sign-up always creates a Customer
        account. Operator accounts are created only by SmartWaste administrators, and no one can change their own role.
      </p>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login"}
          className="font-semibold text-[#0F6B46] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
