"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Package,
  Recycle,
  Search,
  Weight,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { formatTaka, truncate } from "@/lib/utils";

export default function WasteCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Category | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      const data = await api<Category[]>("/api/public/categories?limit=50", { auth: false });
      setCategories(data);
      const requestedId = new URLSearchParams(window.location.search).get("category");
      if (requestedId) {
        const match = data.find((c) => c._id === requestedId);
        if (match) setSelected(match);
      }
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
      {/* Header */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#C9F26B]/25 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
                <Recycle className="h-3.5 w-3.5" /> Waste categories
              </span>
              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                Know what we collect and{" "}
                <span className="relative inline-block">
                  <span className="relative z-10">what it costs.</span>
                  <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-full bg-[#C9F26B]" aria-hidden="true" />
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
                Open any category to see the accepted examples and the current price per kilogram. Only active
                categories are shown here — if a category is deactivated by our team, it disappears from this list and
                from new pickup requests.
              </p>
            </div>
            <label className="relative block w-full lg:w-80">
              <span className="sr-only">Search waste categories</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or item…"
                className="input h-12 w-full rounded-full border-line bg-white pl-10 text-sm outline-none focus:border-[#0F6B46]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-6 pt-4 sm:px-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="surface-card overflow-hidden">
                <div className="skeleton-shimmer h-48 w-full" />
                <div className="space-y-3 p-5">
                  <div className="skeleton-shimmer h-5 w-2/3 rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-full rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-4/5 rounded-lg" />
                  <div className="flex gap-2 pt-1">
                    <div className="skeleton-shimmer h-9 flex-1 rounded-full" />
                    <div className="skeleton-shimmer h-9 flex-1 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : failed ? (
          <div className="surface-card">
            <ErrorState title="Couldn't load waste categories" message="Please check your connection and try again." onRetry={() => void load()} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface-card">
            <EmptyState
              icon={Search}
              title={categories.length === 0 ? "No categories published yet" : `No categories match “${search.trim()}”`}
              description={
                categories.length === 0
                  ? "Our team is still setting up the catalog. Please check back soon."
                  : "Try a different keyword, or clear the search to see all active categories."
              }
              action={
                categories.length > 0 ? (
                  <button type="button" onClick={() => setSearch("")} className="btn btn-outline btn-sm rounded-full border-line">
                    Clear search
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-muted">
              Showing <span className="font-semibold text-ink">{filtered.length}</span> active{" "}
              {filtered.length === 1 ? "category" : "categories"}
              {query ? " matching your search" : ""}.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((cat) => (
                <article key={cat._id} className="surface-card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                  <button
                    type="button"
                    onClick={() => setSelected(cat)}
                    className="relative block h-48 w-full overflow-hidden bg-[#EEF3E4] text-left"
                    aria-label={`View details for ${cat.name}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0F6B46] shadow-sm">
                      {formatTaka(cat.pricePerKg, 0)} / kg
                    </span>
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-display text-lg font-semibold text-ink">{cat.name}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{truncate(cat.description, 120)}</p>
                    {cat.acceptedExamples.length > 0 ? (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {cat.acceptedExamples.slice(0, 3).map((example) => (
                          <span key={example} className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-medium text-[#3b4a43] ring-1 ring-line">
                            {example}
                          </span>
                        ))}
                        {cat.acceptedExamples.length > 3 ? (
                          <span className="px-1 py-1 text-[11px] font-medium text-muted">+{cat.acceptedExamples.length - 3}</span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="mt-5 flex items-center gap-2 pt-1">
                      <button type="button" onClick={() => setSelected(cat)} className="btn btn-sm h-10 flex-1 rounded-full border border-line bg-white text-xs text-ink shadow-none hover:bg-cream">
                        <Info className="h-3.5 w-3.5" /> Details
                      </button>
                      <Link
                        href={`/dashboard/request-pickup?category=${cat._id}`}
                        className="btn btn-primary btn-sm h-10 flex-1 gap-1.5 rounded-full text-xs shadow-none"
                      >
                        <Package className="h-3.5 w-3.5" /> Request Pickup
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Info strip */}
      <section className="mx-auto w-full max-w-7xl px-5 pt-10 sm:px-8">
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-line bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#C9F26B]/45 text-[#0C2B22]">
              <Weight className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-ink">Estimated online, finalised after weighing</p>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                The per-kg price is locked when you submit a request. After collection, your final fee is recalculated
                from the actual weights recorded by the operator.
              </p>
            </div>
          </div>
          <Link href="/services" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0F6B46] hover:underline">
            How pricing works <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Details modal */}
      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Category"}
        description="Category details"
        size="lg"
        footer={
          selected ? (
            <>
              <button type="button" onClick={() => setSelected(null)} className="btn btn-ghost rounded-full">
                Close
              </button>
              <Link
                href={`/dashboard/request-pickup?category=${selected._id}`}
                className="btn btn-primary gap-2 rounded-full px-5 shadow-none"
                onClick={() => setSelected(null)}
              >
                <Package className="h-4 w-4" /> Request Pickup
              </Link>
            </>
          ) : null
        }
      >
        {selected ? (
          <div>
            <div className="h-52 w-full overflow-hidden rounded-2xl bg-[#EEF3E4] sm:h-60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selected.image} alt={selected.name} className="h-full w-full object-cover" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-forest px-3.5 py-1.5 font-display text-sm font-bold text-[#C9F26B]">
                {formatTaka(selected.pricePerKg, 0)} per kg
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0F6B46]" /> Active for new requests
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#3b4a43]">{selected.description}</p>

            <div className="mt-6">
              <h3 className="font-display text-sm font-semibold text-ink">Accepted examples</h3>
              {selected.acceptedExamples.length > 0 ? (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {selected.acceptedExamples.map((example) => (
                    <li key={example} className="flex items-center gap-2 rounded-xl border border-line bg-cream/60 px-3 py-2 text-sm text-[#3b4a43]">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F6B46]" /> {example}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">No specific examples are listed for this category.</p>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-line bg-cream/70 p-4 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">Good to know:</span> {formatTaka(selected.pricePerKg, 0)}/kg is
              saved with your request at submission time. Your final fee will be{" "}
              <span className="font-semibold text-ink">actual weight × saved price per kg</span>, calculated after the
              operator weighs your waste at pickup.
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
