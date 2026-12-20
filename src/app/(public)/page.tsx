"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Droplets,
  FileText,
  Leaf,
  ListChecks,
  Package,
  Recycle,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
  Weight,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { HOW_IT_WORKS, WHY_CHOOSE_US } from "@/lib/constants";
import type { Category, PublicStats } from "@/lib/types";
import { formatNumber, formatTaka, truncate } from "@/lib/utils";

const WHY_ICONS: LucideIcon[] = [Scale, Truck, ShieldCheck, Recycle];

/** Simple icons for the five "How it works" steps, in the same order as HOW_IT_WORKS. */
const HOW_ICONS: LucideIcon[] = [ListChecks, ClipboardList, ShieldCheck, Truck, Recycle];

const ECO_TIPS = [
  {
    icon: Droplets,
    title: "Rinse containers",
    description: "A quick rinse removes food residue so plastic, glass and metal can be recycled cleanly.",
    tint: "bg-sky-50 text-sky-700",
  },
  {
    icon: FileText,
    title: "Keep paper dry",
    description: "Store newspapers and cardboard somewhere dry — wet paper loses value and is harder to recycle.",
    tint: "bg-amber-50 text-amber-700",
  },
  {
    icon: Package,
    title: "Flatten the boxes",
    description: "Flattening cardboard saves space for you and lets our operators carry more recyclables per trip.",
    tint: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: Sparkles,
    title: "Pack e-waste safely",
    description: "Keep chargers, cables and small electronics together in one box — never mix loose batteries with other waste.",
    tint: "bg-violet-50 text-violet-700",
  },
];

const FAQS = [
  {
    q: "How does SmartWaste pricing work?",
    a: "Every waste category has a clear price per kilogram shown on the website. When you submit a request, that day's price is saved with each item. After pickup, the operator records the actual weight and your final fee is calculated from the saved price per kg — the price can never be changed by an operator.",
  },
  {
    q: "When do I pay, and how?",
    a: "You only pay after your waste has been collected and weighed. Once the operator confirms the final fee, your request moves to Awaiting Payment and you can pay securely online through Stripe. Your request is marked Paid only after the payment is verified on our server.",
  },
  {
    q: "Can I cancel a pickup request?",
    a: "Yes — you can cancel your own request while it is Requested, Approved or Scheduled. Once the waste has been collected, the request can no longer be cancelled because collection and fee records already exist.",
  },
  {
    q: "What happens after I pay?",
    a: "The assigned operator processes every item and records how much of the actual weight is recyclable and how much is non-recyclable, optionally linked to a partner recycling center. When all items are processed, your request is marked Completed and you get a notification.",
  },
  {
    q: "What if I have several types of waste?",
    a: "Add each category to the same pickup request with its own estimated weight. After collection, each item gets its own actual weight and — after payment — its own recycling record, so you can track every category separately.",
  },
  {
    q: "Which areas do you serve?",
    a: "Service areas are managed by our team and shown as options in the pickup request form. If your area is not listed yet, it simply has not been added to our coverage — active areas appear automatically as soon as they are available.",
  },
];

const FADE_UP = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-70px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

type StatKey = keyof Pick<PublicStats, "totalWasteCollected" | "totalRecycled" | "activeCategories" | "totalRequests">;

export default function HomePage() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catFailed, setCatFailed] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setStatsFailed(false);
      const data = await api<PublicStats>("/api/public/stats", { auth: false });
      setStats(data);
    } catch {
      setStatsFailed(true);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      setCatLoading(true);
      setCatFailed(false);
      const data = await api<Category[]>("/api/public/categories?limit=6", { auth: false });
      setCategories(data);
    } catch {
      setCatFailed(true);
    } finally {
      setCatLoading(false);
    }
  }, []);

  // Floating hero price card uses a live active category (never a hardcoded price).
  const heroCategory = categories.find((c) => /plastic/i.test(c.name)) || categories[0];

  useEffect(() => {
    void loadStats();
    void loadCategories();
  }, [loadStats, loadCategories]);

  const statCards: { key: StatKey; label: string; suffix: string; icon: LucideIcon }[] = [
    { key: "totalWasteCollected", label: "Kg of waste collected", suffix: " kg", icon: Weight },
    { key: "totalRecycled", label: "Kg recycled & recovered", suffix: " kg", icon: Recycle },
    { key: "totalRequests", label: "Pickup requests handled", suffix: "", icon: Truck },
    { key: "activeCategories", label: "Waste categories accepted", suffix: "", icon: Leaf },
  ];

  const statValue = (key: StatKey, suffix: string) => {
    if (!stats) return statsFailed ? "—" : null;
    const raw = Number(stats[key] ?? 0);
    return `${formatNumber(raw, key === "totalWasteCollected" || key === "totalRecycled" ? 1 : 0)}${suffix}`;
  };

  const recycledPct =
    stats && stats.totalWasteCollected > 0
      ? Math.min(100, Math.round((stats.totalRecycled / stats.totalWasteCollected) * 100))
      : 0;

  return (
    <>
      {/* ══════════════ 1. HERO + LIVE STATS ══════════════ */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-[#C9F26B]/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 top-40 h-96 w-96 rounded-full bg-emerald-700/10 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-14 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-20 lg:pt-16">
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46] shadow-sm">
              <Leaf className="h-3.5 w-3.5" /> Smart waste collection &amp; recycling platform
            </span>
            <h1 className="mt-6 font-display text-[2.45rem] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
              Waste pickup, made as simple as a{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span className="relative z-10">tap.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-full bg-[#C9F26B] sm:h-4" aria-hidden="true" />
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              Book a doorstep pickup for plastic, paper, glass, metal, organic waste and e-waste at transparent per-kg
              prices. We weigh it at your door, you pay securely after collection, and you can follow every item all
              the way to recycling.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/dashboard/request-pickup" className="btn btn-primary h-12 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15">
                Request Pickup <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="btn h-12 min-h-0 gap-2 rounded-full border border-line bg-white px-6 text-sm text-ink shadow-none hover:bg-cream">
                Explore Services <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F6B46]" /> Transparent per-kg pricing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F6B46]" /> Verified doorstep pickup
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F6B46]" /> Secure online payments
              </span>
            </div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-[520px]"
          >
            <div className="relative overflow-hidden rounded-[2.5rem] bg-forest p-6 pb-7 text-white shadow-2xl shadow-forest/25 sm:p-8">
              <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#C9F26B]/15 blur-2xl" aria-hidden="true" />

              <div className="relative flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/80">Pickup overview</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C9F26B] px-3 py-1 text-[11px] font-bold text-[#0C2B22]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0C2B22]" /> Live tracking
                </span>
              </div>

              {/* Illustration */}
              <div className="relative mt-5 flex items-center justify-center">
                <svg viewBox="0 0 420 250" className="h-auto w-full max-w-[420px]" role="img" aria-label="Illustration of sorted recyclable waste">
                  <circle cx="210" cy="128" r="104" fill="rgba(201,242,107,0.10)" />
                  <circle cx="210" cy="128" r="74" fill="rgba(201,242,107,0.10)" />
                  {/* big bin */}
                  <rect x="160" y="72" width="100" height="128" rx="16" fill="#F8F7F1" />
                  <rect x="160" y="72" width="100" height="26" rx="13" fill="#E7E5DA" />
                  <rect x="186" y="58" width="48" height="18" rx="9" fill="#E7E5DA" />
                  <path d="M184 120h52M184 146h52M184 172h52" stroke="#0F6B46" strokeOpacity="0.22" strokeWidth="6" strokeLinecap="round" />
                  <path d="M208 118c14-2.6 22.5-10.4 26-25-13.4 3-22 10.4-26 25Z" fill="#0F6B46" />
                  <path d="M208 118c-6-7.6-4.6-16 .5-22.6" stroke="#C9F26B" strokeWidth="3.4" strokeLinecap="round" fill="none" />
                  {/* bottle */}
                  <g transform="translate(54 104)">
                    <rect x="16" y="0" width="18" height="12" rx="4" fill="#4A9BB8" />
                    <path d="M12 14h26l7 20v52a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8V34l7-20Z" fill="#8FD0E8" />
                    <rect x="12" y="46" width="32" height="18" fill="#F8F7F1" opacity="0.85" />
                    <path d="M5 34h46" stroke="#4A9BB8" strokeWidth="3" />
                  </g>
                  {/* cardboard/paper stack */}
                  <g transform="translate(300 128)">
                    <rect x="0" y="24" width="84" height="48" rx="8" fill="#F2B84B" />
                    <rect x="10" y="6" width="64" height="40" rx="7" fill="#F7CE7E" transform="rotate(-7 42 26)" />
                    <path d="M36 12l10 14-10 14" stroke="#B77E1E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </g>
                  {/* glass jar */}
                  <g transform="translate(52 52)">
                    <rect x="12" y="0" width="28" height="12" rx="5" fill="#C9F26B" />
                    <rect x="6" y="14" width="40" height="52" rx="12" fill="#B9E4C9" />
                    <rect x="11" y="34" width="30" height="20" rx="5" fill="#F8F7F1" opacity="0.8" />
                  </g>
                  {/* leaf sprigs */}
                  <path d="M118 206c10-18 26-26 46-26" stroke="#C9F26B" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <path d="M332 70c10 6 14 16 12 28-12-2-18-10-18-22" fill="#C9F26B" />
                  <path d="M86 190c-10 2-18 9-22 20 12 0 20-6 24-16" fill="#C9F26B" />
                  <circle cx="320" cy="52" r="6" fill="#F2B84B" />
                  <circle cx="88" cy="62" r="4" fill="#F2B84B" />
                </svg>
              </div>

              <div className="relative mt-3 grid grid-cols-3 gap-2.5">
                {[
                  { icon: CalendarDays, label: "Schedule", value: "Choose a slot" },
                  { icon: Scale, label: "Weigh", value: "At your door" },
                  { icon: CreditCard, label: "Pay", value: "After pickup" },
                ].map((step) => (
                  <div key={step.label} className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-3">
                    <step.icon className="h-4 w-4 text-[#C9F26B]" />
                    <p className="mt-2 text-[11px] font-medium text-white/55">{step.label}</p>
                    <p className="text-xs font-semibold text-white">{step.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {heroCategory ? (
              <div className="animate-float absolute -left-3 top-24 hidden max-w-[13rem] rounded-2xl border border-line bg-white px-4 py-3 shadow-xl shadow-forest/10 sm:block">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted">{heroCategory.name}</p>
                <p className="font-display text-lg font-bold leading-tight text-ink">
                  ৳{formatNumber(heroCategory.pricePerKg)} <span className="text-xs font-medium text-muted">/ kg</span>
                </p>
              </div>
            ) : null}
            <div className="animate-float-slow absolute -bottom-5 right-2 hidden items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 shadow-xl shadow-forest/10 sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-[#0F6B46]">
                <BadgeCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-ink">Recycling tracked</p>
                <p className="text-[10px] text-muted">Item by item, to the last gram</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Live stats */}
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
          <div className="grid grid-cols-2 gap-3 rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-5 lg:grid-cols-4">
            {statCards.map((s) => {
              const value = statValue(s.key, s.suffix);
              return (
                <div key={s.key} className="flex items-center gap-3 rounded-2xl px-2 py-2 sm:px-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#C9F26B]/45 text-[#0C2B22]">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    {value === null ? (
                      <div className="skeleton-shimmer h-7 w-20 rounded-lg" aria-hidden="true" />
                    ) : (
                      <p className="font-display text-xl font-bold leading-none text-ink sm:text-2xl">{value}</p>
                    )}
                    <p className="mt-1 text-xs leading-snug text-muted">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
          {statsFailed ? (
            <p className="mt-2 text-center text-[11px] text-muted">Live impact numbers are temporarily unavailable.</p>
          ) : null}
        </div>
      </section>

      {/* ══════════════ 2. DYNAMIC CATEGORIES ══════════════ */}
      <section className="mx-auto w-full max-w-7xl px-5 py-6 sm:px-8 lg:py-10">
        <motion.div {...FADE_UP} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">What we collect</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">Waste categories</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              Live from our platform — every category below is currently active with its price per kilogram. Tap a
              category to see accepted examples.
            </p>
          </div>
          <Link href="/waste-categories" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#0F6B46] hover:underline">
            View all categories <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catLoading ? (
            [0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="surface-card overflow-hidden">
                <div className="skeleton-shimmer h-44 w-full" />
                <div className="space-y-3 p-5">
                  <div className="skeleton-shimmer h-5 w-2/3 rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-full rounded-lg" />
                  <div className="skeleton-shimmer h-4 w-4/5 rounded-lg" />
                  <div className="skeleton-shimmer h-9 w-28 rounded-full" />
                </div>
              </div>
            ))
          ) : catFailed ? (
            <div className="col-span-full rounded-3xl border border-line bg-white px-6 py-10 text-center">
              <p className="text-sm font-medium text-ink">We couldn&apos;t load the waste categories right now.</p>
              <button type="button" onClick={() => void loadCategories()} className="btn btn-outline btn-sm mt-4 rounded-full border-line">
                Try again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-line bg-white px-6 py-10 text-center">
              <p className="text-sm font-medium text-ink">No waste categories are published yet.</p>
              <p className="mt-1 text-sm text-muted">Please check back soon — our team is setting up the catalog.</p>
            </div>
          ) : (
            categories.map((cat, idx) => (
              <motion.article
                key={cat._id}
                {...FADE_UP}
                transition={{ ...FADE_UP.transition, delay: idx * 0.05 }}
                className="surface-card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
              >
                <Link href="/waste-categories" className="relative block h-44 overflow-hidden bg-[#EEF3E4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0F6B46] shadow-sm">
                    {formatTaka(cat.pricePerKg, 0)} / kg
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-lg font-semibold text-ink">{cat.name}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{truncate(cat.description, 110)}</p>
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <Link href="/waste-categories" className="text-xs font-semibold text-muted transition hover:text-[#0F6B46]">
                      Learn More
                    </Link>
                    <Link
                      href={`/dashboard/request-pickup?category=${cat._id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white transition hover:bg-forest-800"
                    >
                      Request pickup <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))
          )}
        </div>
      </section>

      {/* ══════════════ 3. WHY CHOOSE US ══════════════ */}
      <section className="mt-14 bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <motion.div {...FADE_UP} className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">Why SmartWaste</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
              Built to make recycling honest and effortless
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              From the first price you see to the final recycling record, everything is transparent, verified and
              easy to follow.
            </p>
          </motion.div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((item, idx) => {
              const Icon = WHY_ICONS[idx % WHY_ICONS.length];
              return (
                <motion.div
                  key={item.title}
                  {...FADE_UP}
                  transition={{ ...FADE_UP.transition, delay: idx * 0.06 }}
                  className="rounded-3xl border border-line bg-cream/60 p-6 transition hover:-translate-y-1 hover:bg-white hover:shadow-lg"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-[#C9F26B]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 font-display text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════ 4. HOW IT WORKS ══════════════ */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <motion.div {...FADE_UP} className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
            From clutter to recycled in five simple steps
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            No phone calls, no haggling over weight, no guessing where your waste ends up.
          </p>
        </motion.div>

        <div className="relative mt-12">
          <div className="absolute left-0 right-0 top-7 hidden h-px bg-line lg:block" aria-hidden="true" />
          <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
            {HOW_IT_WORKS.map((step, idx) => {
              const StepIcon = HOW_ICONS[idx] ?? ListChecks;
              return (
              <motion.li
                key={step.title}
                {...FADE_UP}
                transition={{ ...FADE_UP.transition, delay: idx * 0.07 }}
                className="relative"
              >
                <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                  <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-forest text-[#C9F26B] shadow-lg shadow-forest/15 ring-4 ring-cream">
                    <StepIcon className="h-6 w-6" />
                    <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#C9F26B] font-display text-[11px] font-bold text-[#0C2B22] ring-2 ring-cream">
                      {idx + 1}
                    </span>
                  </span>
                  <h3 className="font-display text-base font-semibold text-ink lg:mt-4">{step.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-muted lg:pr-2">{step.description}</p>
              </motion.li>
              );
            })}
          </ol>
        </div>

        <div className="mt-12 flex justify-center">
          <Link href="/register" className="btn btn-primary h-12 min-h-0 gap-2 rounded-full px-7 text-sm shadow-lg shadow-emerald-900/15">
            Start your first pickup <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ══════════════ 5. RECYCLING AWARENESS ══════════════ */}
      <section className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <motion.div {...FADE_UP} className="relative overflow-hidden rounded-[2.5rem] bg-forest px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#C9F26B]/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#C9F26B]">
                <Recycle className="h-3.5 w-3.5" /> Recycling awareness
              </span>
              <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.2rem]">
                What happens to your waste after pickup?
              </h2>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/70">
                Waste is not one thing. After collection, our operators weigh every item and record exactly how much
                is recyclable and how much is non-recyclable. Recyclables go to partner recycling centers to be
                turned into new materials, while non-recyclable residue is handled responsibly.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-white/80">
                {[
                  "Every item is weighed at your door and priced from the saved per-kg rate.",
                  "Recyclable and non-recyclable weights must add up to the actual collected weight.",
                  "Each processed item can be linked to a real, active recycling center.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Link href="/about" className="btn mt-8 h-11 min-h-0 gap-2 rounded-full border-0 bg-[#C9F26B] px-6 text-sm font-semibold text-[#0C2B22] hover:bg-[#b9e75a]">
                Learn about our mission <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-6 backdrop-blur">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-white/55">Recycled &amp; recovered</p>
                    <p className="mt-1 font-display text-3xl font-bold text-[#C9F26B]">
                      {stats ? `${formatNumber(stats.totalRecycled, 1)} kg` : statsFailed ? "—" : <span className="skeleton-shimmer inline-block h-8 w-28 rounded-lg align-middle" />}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#C9F26B]/15 px-3 py-1 font-display text-sm font-bold text-[#C9F26B]">
                    {stats ? `${recycledPct}%` : "—"}
                  </span>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C9F26B] to-emerald-300 transition-all duration-700"
                    style={{ width: `${stats ? Math.max(recycledPct, stats.totalRecycled > 0 ? 4 : 0) : 0}%` }}
                  />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-white/55">
                  Share of all collected weight that has been split out as recyclable material and processed at our
                  partner centers.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-5">
                  <Weight className="h-5 w-5 text-[#C9F26B]" />
                  <p className="mt-3 font-display text-2xl font-bold">
                    {stats ? `${formatNumber(stats.totalWasteCollected, 1)} kg` : statsFailed ? "—" : <span className="skeleton-shimmer inline-block h-6 w-20 rounded-lg align-middle" />}
                  </p>
                  <p className="mt-1 text-xs text-white/55">Total waste weighed &amp; collected</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-5">
                  <Leaf className="h-5 w-5 text-[#C9F26B]" />
                  <p className="mt-3 font-display text-2xl font-bold">
                    {stats ? formatNumber(stats.activeAreas, 0) : statsFailed ? "—" : <span className="skeleton-shimmer inline-block h-6 w-12 rounded-lg align-middle" />}
                  </p>
                  <p className="mt-1 text-xs text-white/55">Active service areas</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ══════════════ 6. ECO TIPS ══════════════ */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <motion.div {...FADE_UP} className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">Eco tips</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
            Small habits that make a big difference
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            A few minutes of preparation before pickup keeps more material out of landfill and raises the quality of
            what gets recycled.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ECO_TIPS.map((tip, idx) => (
            <motion.div
              key={tip.title}
              {...FADE_UP}
              transition={{ ...FADE_UP.transition, delay: idx * 0.06 }}
              className="surface-card flex h-full flex-col p-6"
            >
              <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tip.tint}`}>
                <tip.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-base font-semibold text-ink">{tip.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{tip.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══════════════ 7. FAQ ══════════════ */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <motion.div {...FADE_UP}>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">FAQ</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Quick answers about pricing, payments, cancellations and recycling. Still curious? Tap the chat button at
              the bottom-right and ask EcoBot — no sign-in needed.
            </p>
            <div className="mt-6 rounded-3xl border border-line bg-cream/70 p-5">
              <p className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-[#C9F26B]">
                  <Sparkles className="h-4 w-4" />
                </span>
                Need a hand choosing categories?
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Check the accepted examples on the waste categories page or ask EcoBot using the chat button at the
                bottom-right.
              </p>
              <Link href="/waste-categories" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6B46] hover:underline">
                Explore waste categories <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          <motion.div {...FADE_UP} className="space-y-3">
            {FAQS.map((faq, idx) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-line bg-cream/50 px-5 py-4 transition open:bg-white open:shadow-sm"
                open={idx === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-ink ring-1 ring-line transition group-open:rotate-180 group-open:bg-forest group-open:text-[#C9F26B] group-open:ring-forest">
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </summary>
                <p className="mt-3 pr-8 text-sm leading-relaxed text-muted">{faq.a}</p>
              </details>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto w-full max-w-7xl px-5 pt-16 sm:px-8">
        <motion.div
          {...FADE_UP}
          className="relative overflow-hidden rounded-[2.5rem] border border-line bg-[#C9F26B] px-6 py-10 sm:px-10 sm:py-12"
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/35 blur-2xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0C2B22] sm:text-[2.1rem]">
                Ready to clear out the clutter?
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#0C2B22]/70">
                Create your free customer account, pick your categories and choose a pickup slot. You only pay after
                your waste is collected and weighed.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn h-12 min-h-0 gap-2 rounded-full border-0 bg-forest px-6 text-sm text-white hover:bg-forest-800">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="btn h-12 min-h-0 rounded-full border border-[#0C2B22]/15 bg-white/70 px-6 text-sm text-[#0C2B22] hover:bg-white">
                See services &amp; pricing
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}
