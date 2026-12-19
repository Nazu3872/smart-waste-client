"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Package,
  Recycle,
  Scale,
  Search,
  Truck,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { formatTaka, truncate } from "@/lib/utils";

const INCLUDED = [
  {
    icon: CalendarDays,
    title: "Flexible scheduling",
    description: "Pick a preferred date and a time slot when you submit your request. Your assigned operator confirms the schedule.",
  },
  {
    icon: Truck,
    title: "Approved doorstep collection",
    description: "Every request is reviewed by an administrator and assigned to an active, trained operator before pickup.",
  },
  {
    icon: Scale,
    title: "Actual-weight billing",
    description: "Operators record the real weight of every item at your door. The final fee uses the price locked at submission.",
  },
  {
    icon: CreditCard,
    title: "Secure verified payments",
    description: "Pay online through Stripe or SSLCommerz once the final fee is ready. Payments are verified server-side before they count.",
  },
];

export default function ServicesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      const data = await api<Category[]>("/api/public/categories?limit=50", { auth: false });
      setCategories(data);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? categories.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.description.toLowerCase().includes(query) ||
          c.acceptedExamples.some((e) => e.toLowerCase().includes(query))
      )
    : categories;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#C9F26B]/25 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-10 pt-14 sm:px-8 lg:pt-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
              <Recycle className="h-3.5 w-3.5" /> Services &amp; pricing
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              Everything you need for a{" "}
              <span className="relative inline-block">
                <span className="relative z-10">cleaner home.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-full bg-[#C9F26B]" aria-hidden="true" />
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
              One simple service: we collect your sorted waste from your doorstep, weigh it honestly and make sure it
              reaches the right recycling stream. Pricing comes directly from our live waste categories — no hidden
              charges.
            </p>
          </div>
        </div>
      </section>

      {/* What's included */}
      <section className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {INCLUDED.map((item) => (
            <div key={item.title} className="surface-card flex h-full flex-col p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-[#C9F26B]">
                <item.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-5 font-display text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories & pricing */}
      <section className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">Live pricing</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
              Waste categories we service
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              These categories are active right now. The price per kg shown is exactly what gets saved with your
              request and used to calculate your final fee after weighing.
            </p>
          </div>
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search services</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories…"
              className="input h-11 w-full rounded-full border-line bg-white pl-10 text-sm outline-none focus:border-[#0F6B46]"
            />
          </label>
        </div>

        <div className="mt-8 space-y-4">
          {loading ? (
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="surface-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                <div className="skeleton-shimmer h-28 w-full rounded-2xl sm:w-44" />
                <div className="flex-1 space-y-3">
                  <div className="skeleton-shimmer h-5 w-1/3 rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-full rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-2/3 rounded-lg" />
                </div>
                <div className="skeleton-shimmer h-10 w-32 rounded-full" />
              </div>
            ))
          ) : failed ? (
            <div className="surface-card px-6 py-12 text-center">
              <p className="text-sm font-medium text-ink">We couldn&apos;t load the service catalog right now.</p>
              <button type="button" onClick={() => void load()} className="btn btn-outline btn-sm mt-4 rounded-full border-line">
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface-card px-6 py-12 text-center">
              <p className="text-sm font-medium text-ink">
                {categories.length === 0 ? "No waste categories are published yet." : `No categories match “${search.trim()}”.`}
              </p>
              {categories.length > 0 ? (
                <button type="button" onClick={() => setSearch("")} className="btn btn-outline btn-sm mt-4 rounded-full border-line">
                  Clear search
                </button>
              ) : null}
            </div>
          ) : (
            filtered.map((cat) => (
              <article key={cat._id} className="surface-card flex flex-col gap-5 p-5 transition hover:shadow-md sm:flex-row sm:items-center">
                <div className="h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-[#EEF3E4] sm:h-28 sm:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-ink">{cat.name}</h3>
                    <span className="rounded-full bg-[#C9F26B]/45 px-2.5 py-0.5 text-xs font-bold text-[#0C2B22]">
                      {formatTaka(cat.pricePerKg, 0)} / kg
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{truncate(cat.description, 170)}</p>
                  {cat.acceptedExamples.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {cat.acceptedExamples.slice(0, 4).map((example) => (
                        <span
                          key={example}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-cream/70 px-2.5 py-1 text-[11px] font-medium text-[#3b4a43]"
                        >
                          <CheckCircle2 className="h-3 w-3 text-[#0F6B46]" /> {example}
                        </span>
                      ))}
                      {cat.acceptedExamples.length > 4 ? (
                        <span className="px-1 text-[11px] text-muted">+{cat.acceptedExamples.length - 4} more</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                  <Link
                    href={`/dashboard/request-pickup?category=${cat._id}`}
                    className="btn btn-primary h-11 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none"
                  >
                    <Package className="h-4 w-4" /> Request pickup
                  </Link>
                  <Link href="/waste-categories" className="text-center text-xs font-semibold text-muted transition hover:text-[#0F6B46] sm:text-right">
                    View details
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Pricing note + CTA */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-4 pt-8 sm:px-8">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="surface-card p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-ink">How your final fee is calculated</h2>
            <ol className="mt-5 space-y-4">
              {[
                "When you submit a request, the current price per kg of each category is saved with that item.",
                "After collection, the operator records the actual weight of each item — prices can never be edited by operators.",
                "Your final fee is the sum of actual weight × saved price per kg for every item in the request.",
                "Once the final fee is confirmed, you pay online through the secure Stripe or SSLCommerz gateway.",
              ].map((step, idx) => (
                <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-muted">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-forest font-display text-[11px] font-bold text-[#C9F26B]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col justify-between rounded-3xl bg-forest p-6 text-white sm:p-8">
            <div>
              <h2 className="font-display text-xl font-bold">Ready when you are</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Create your free customer account and schedule your first pickup in under two minutes.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link href="/register" className="btn h-11 min-h-0 gap-2 rounded-full border-0 bg-[#C9F26B] px-5 text-sm font-semibold text-[#0C2B22] hover:bg-[#b9e75a]">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/waste-categories" className="btn h-11 min-h-0 rounded-full border border-white/20 bg-white/5 px-5 text-sm text-white hover:bg-white/10">
                Browse all categories
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
