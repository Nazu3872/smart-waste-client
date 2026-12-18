"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app error]", error);
  }, [error]);

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-cream">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-300/30 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-emerald-700/10 blur-3xl" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="btn btn-ghost btn-sm rounded-full">
          <Home className="h-4 w-4" /> Home
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center sm:px-8">
        <div className="grid h-40 w-40 place-items-center rounded-[2.25rem] bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <AlertTriangle className="h-16 w-16" strokeWidth={1.6} />
        </div>
        <p className="mt-10 font-display text-7xl font-extrabold leading-none tracking-tight text-forest sm:text-8xl">500</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">Something went wrong on our side</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          An unexpected error interrupted this page. You can try again — if it keeps happening, please head back to the
          homepage and retry in a moment.
        </p>
        {error.digest ? (
          <p className="mt-3 rounded-full bg-white px-3 py-1 font-mono text-xs text-muted ring-1 ring-line">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary rounded-full px-6">
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn btn-outline rounded-full border-line bg-white px-6">
            <Home className="h-4 w-4" /> Go to homepage
          </Link>
        </div>
      </section>
    </main>
  );
}
