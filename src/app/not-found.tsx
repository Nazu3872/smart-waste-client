import Link from "next/link";
import { ArrowLeft, Home, SearchX } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-cream">
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#C9F26B]/30 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-emerald-700/10 blur-3xl" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link href="/" className="btn btn-ghost btn-sm rounded-full">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center sm:px-8">
        <div className="relative grid h-40 w-40 place-items-center rounded-[2.25rem] bg-forest text-lime-brand shadow-xl shadow-forest/20">
          <SearchX className="h-16 w-16" strokeWidth={1.6} />
          <span className="absolute -right-3 -top-3 rounded-full bg-[#C9F26B] px-3 py-1 font-display text-sm font-bold text-forest shadow">
            Empty
          </span>
        </div>
        <p className="mt-10 font-display text-7xl font-extrabold leading-none tracking-tight text-forest sm:text-8xl">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">This bin is empty</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
          The page you are looking for was moved, removed or never existed. Let&apos;s get you back to something useful.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-primary rounded-full px-6">
            <Home className="h-4 w-4" /> Go to homepage
          </Link>
          <Link href="/waste-categories" className="btn btn-outline rounded-full border-line bg-white px-6">
            Browse waste categories
          </Link>
        </div>
      </section>
    </main>
  );
}
