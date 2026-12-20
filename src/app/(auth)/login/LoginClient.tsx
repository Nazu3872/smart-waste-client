"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { api, clearApiToken, getErrorMessage, ApiError } from "@/lib/api";
import { oauthCallback, safeRoleRedirect } from "@/lib/redirect";
import { Spinner } from "@/components/ui/Skeleton";
import type { MeProfile } from "@/lib/types";

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "customer@smartwaste.com" },
  { label: "Operator", email: "operator@smartwaste.com" },
];
const DEMO_PASSWORD = "Demo@12345";

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const { data: session, isPending } = authClient.useSession();
  const signedInUser = session?.user as SessionUser | undefined;
  const activeSessionUser = signedInUser && signedInUser.isActive !== false ? signedInUser : undefined;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState("");

  // Signed-in users who open /login are sent straight to their role dashboard
  // (or back to the safe in-app page they were trying to reach).
  useEffect(() => {
    if (isPending || !activeSessionUser) return;
    router.replace(safeRoleRedirect(redirectParam, activeSessionUser.role));
  }, [isPending, activeSessionUser, redirectParam, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setFormError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.signIn.email({ email: cleanEmail, password });
      if (error) {
        toast.error(error.message || "Invalid email or password. Please try again.");
        setSubmitting(false);
        return;
      }
      clearApiToken();

      // Load the fresh profile from the API to confirm the account is active and get its role.
      let profile: MeProfile | null = null;
      try {
        profile = await api<MeProfile>("/api/me");
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          await authClient.signOut().catch(() => undefined);
          clearApiToken();
          toast.error(err.message || "Your account has been deactivated. Please contact a SmartWaste administrator.");
          setSubmitting(false);
          return;
        }
        // Non-fatal: fall back to session data
      }
      const session = await authClient.getSession();
      const sessionUser = session.data?.user as SessionUser | undefined;
      const role = (profile?.role || sessionUser?.role || "customer") as "customer" | "operator" | "admin";

      toast.success(`Welcome back${profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}!`);
      router.replace(safeRoleRedirect(redirectParam, role));
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const google = async () => {
    if (!GOOGLE_ENABLED) {
      toast.info("Google sign-in is not configured on this deployment yet. Please use email and password.");
      return;
    }
    setGoogleLoading(true);
    try {
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: oauthCallback(redirectParam) });
      if (error) {
        toast.error(error.message || "Could not start Google sign-in. Please try again.");
        setGoogleLoading(false);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setGoogleLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setFormError("");
  };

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
      <h1 className="font-display text-[2rem] font-bold leading-tight tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign in to manage your pickups, payments and recycling — or your operator and admin workspace.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {formError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {formError}
          </div>
        ) : null}

        <label className="block">
          <span className="label-text-sm">Email address</span>
          <span className="relative mt-1.5 block">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input h-12 w-full rounded-xl border-line bg-white pl-11 text-sm outline-none transition focus:border-[#0F6B46]"
              required
            />
          </span>
        </label>

        <label className="block">
          <span className="label-text-sm">Password</span>
          <span className="relative mt-1.5 block">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="input h-12 w-full rounded-xl border-line bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#0F6B46]"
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
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary mt-2 h-12 min-h-0 w-full gap-2 rounded-full text-sm font-semibold shadow-lg shadow-emerald-900/15"
        >
          {submitting ? (
            <>
              <Spinner className="h-4 w-4" /> Signing in…
            </>
          ) : (
            <>
              Sign in <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs font-medium text-muted">or continue with</span>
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

      <p className="mt-6 text-center text-sm text-muted">
        New to SmartWaste?{" "}
        <Link
          href={redirectParam ? `/register?redirect=${encodeURIComponent(redirectParam)}` : "/register"}
          className="font-semibold text-[#0F6B46] hover:underline"
        >
          Create a customer account
        </Link>
      </p>

      <div className="mt-8 rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-[#0F6B46]" /> Demo accounts
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Try the platform instantly — tap an account to fill its credentials, then press Sign in.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc.email)}
              className="rounded-xl border border-line bg-cream/60 px-3 py-2.5 text-left transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/50"
            >
              <span className="block text-xs font-semibold text-ink">{acc.label}</span>
              <span className="mt-0.5 block truncate text-[11px] text-muted">{acc.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F6B46]" />
          Demo password: <span className="font-mono font-semibold text-ink">{DEMO_PASSWORD}</span> · Admin uses the credentials
          configured by the platform owner.
        </p>
      </div>
    </div>
  );
}
