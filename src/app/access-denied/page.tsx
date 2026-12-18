"use client";

import Link from "next/link";
import { ArrowRight, Home, ShieldBan } from "lucide-react";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { Logo } from "@/components/layout/Logo";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/constants";

export default function AccessDeniedPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-cream">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rose-300/30 blur-3xl" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="btn btn-ghost btn-sm rounded-full">
          <Home className="h-4 w-4" /> Home
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center sm:px-8">
        <div className="grid h-36 w-36 place-items-center rounded-[2rem] bg-forest text-[#F2B84B] shadow-xl shadow-forest/20">
          <ShieldBan className="h-14 w-14" strokeWidth={1.6} />
        </div>
        <p className="mt-9 font-display text-6xl font-extrabold leading-none tracking-tight text-forest sm:text-7xl">403</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">Access denied</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          {user
            ? `You are signed in as a ${ROLE_LABEL[user.role] ?? user.role}, so this workspace isn't available to your account. Head to your own dashboard to continue.`
            : "This workspace is restricted to a different role. Please sign in with the right account to continue."}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {user ? (
            <>
              <Link href={ROLE_HOME[user.role] || "/"} className="btn btn-primary rounded-full px-6">
                Go to my dashboard <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/" className="btn btn-outline rounded-full border-line bg-white px-6">
                Back to homepage
              </Link>
            </>
          ) : (
            <Link href="/login" className="btn btn-primary rounded-full px-6">
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
