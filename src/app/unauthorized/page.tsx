"use client";

import Link from "next/link";
import { ArrowRight, Home, LockKeyhole } from "lucide-react";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { Logo } from "@/components/layout/Logo";
import { ROLE_HOME } from "@/lib/constants";

export default function UnauthorizedPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-cream">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#C9F26B]/30 blur-3xl" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="btn btn-ghost btn-sm rounded-full">
          <Home className="h-4 w-4" /> Home
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center sm:px-8">
        <div className="grid h-36 w-36 place-items-center rounded-[2rem] bg-forest text-lime-brand shadow-xl shadow-forest/20">
          <LockKeyhole className="h-14 w-14" strokeWidth={1.6} />
        </div>
        <p className="mt-9 font-display text-6xl font-extrabold leading-none tracking-tight text-forest sm:text-7xl">401</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">You need to sign in first</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          This page is only available to signed-in SmartWaste users. Sign in with your account or create a new customer
          account in less than a minute.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {user ? (
            <Link href={ROLE_HOME[user.role] || "/dashboard"} className="btn btn-primary rounded-full px-6">
              Go to my dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-primary rounded-full px-6">
                Sign in to continue <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/register" className="btn btn-outline rounded-full border-line bg-white px-6">
                Create an account
              </Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
