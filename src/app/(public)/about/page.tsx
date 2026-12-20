import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  HeartHandshake,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import { LogoMark } from "@/components/layout/Logo";

export const metadata: Metadata = {
  title: "About",
  description: "Learn about SmartWaste's mission to make waste collection and recycling transparent, convenient and accountable.",
};

const VALUES = [
  {
    icon: Eye,
    title: "Radical transparency",
    description: "Prices per kg are published up front and locked at request time. Final fees come only from actual weights and the saved price.",
  },
  {
    icon: ShieldCheck,
    title: "Accountability at every step",
    description: "Each status change, weight, payment and recycling entry is recorded — nothing is edited silently or left to guesswork.",
  },
  {
    icon: HeartHandshake,
    title: "Responsible recycling",
    description: "Every processed item is split into recyclable and non-recyclable portions and can be linked to a real partner recycling center.",
  },
  {
    icon: Sparkles,
    title: "Simplicity for everyone",
    description: "Residents book pickups in minutes, operators work from a clear queue, and administrators see the whole picture in one place.",
  },
];

const ROLES = [
  {
    icon: Users,
    title: "For customers",
    points: ["Book doorstep pickups for one or many categories", "Track every status change in a live timeline", "Pay securely only after collection", "Follow recycling results item by item"],
  },
  {
    icon: Truck,
    title: "For operators",
    points: ["See assigned pickups and confirm schedules", "Record actual weights with optional proof photos", "Send final fees for payment with one confirmation", "Process recycling and close requests when complete"],
  },
  {
    icon: ClipboardCheck,
    title: "For administrators",
    points: ["Manage categories, areas and recycling centers", "Create and control operator accounts", "Approve, assign, reassign or cancel requests", "Monitor revenue, waste and center performance"],
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#C9F26B]/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 top-24 h-80 w-80 rounded-full bg-emerald-700/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pb-14 pt-14 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-20 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
              <Leaf className="h-3.5 w-3.5" /> About SmartWaste
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              We&apos;re building a cleaner way to handle{" "}
              <span className="relative inline-block">
                <span className="relative z-10">everyday waste.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-full bg-[#C9F26B]" aria-hidden="true" />
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
              SmartWaste is a smart waste collection and recycling platform that connects households with trained
              operators and partner recycling centers. Our goal is simple: make responsible waste disposal as easy as
              ordering food — and prove exactly where every kilogram goes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-primary h-12 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15">
                Join as a customer <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/waste-categories" className="btn h-12 min-h-0 rounded-full border border-line bg-white px-6 text-sm text-ink shadow-none hover:bg-cream">
                See what we collect
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="relative overflow-hidden rounded-[2.5rem] bg-forest p-8 text-white shadow-2xl shadow-forest/25">
              <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#C9F26B]/15 blur-2xl" aria-hidden="true" />
              <div className="relative flex items-center gap-4">
                <div className="rounded-2xl bg-white/10 p-2">
                  <LogoMark className="h-14 w-14" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold">Our promise</p>
                  <p className="text-xs text-white/60">Fair prices. Real weights. Real recycling.</p>
                </div>
              </div>
              <ul className="relative mt-7 space-y-4">
                {[
                  "The price you see is the price used — locked when you request.",
                  "You pay only after your waste is collected and weighed.",
                  "Recyclable and non-recyclable weights must balance to the gram.",
                  "Every payment is verified with the gateway before it counts.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3 text-sm leading-relaxed text-white/80">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="relative mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
                <BadgeCheck className="h-5 w-5 shrink-0 text-[#C9F26B]" />
                <p className="text-xs leading-relaxed text-white/70">
                  Built for three focused roles — customers, operators and administrators — each with exactly the
                  tools they need.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">Our mission</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
              Recycling should be the easiest option, not the hardest
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              In many neighbourhoods, recyclable material ends up in mixed landfill simply because collection is
              inconvenient and pricing is unclear. SmartWaste removes both barriers.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Customers schedule a pickup in minutes and know the price per kilogram for every category. Operators are
              given a clear, accountable workflow — confirm a schedule, weigh what they collect, and hand the final fee
              to the platform. Administrators manage the catalog, service areas and recycling partners so the network
              keeps running reliably.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Truck, stat: "Doorstep", label: "Collection after admin approval and operator scheduling" },
              { icon: BadgeCheck, stat: "Verified", label: "Payments verified server-side before marking a request paid" },
              { icon: Recycle, stat: "Tracked", label: "Item-level recycling records, optionally linked to partner centers" },
            ].map((item) => (
              <div key={item.stat} className="flex flex-col rounded-3xl border border-line bg-cream/60 p-5">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest text-[#C9F26B]">
                  <item.icon className="h-5 w-5" />
                </span>
                <p className="mt-5 font-display text-xl font-bold text-ink">{item.stat}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">What we stand for</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">Our core values</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            These principles shape every screen, workflow and decision on the platform.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div key={v.title} className="surface-card flex h-full flex-col p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#C9F26B]/45 text-[#0C2B22]">
                <v.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-base font-semibold text-ink">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{v.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How roles work */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F6B46]">How the platform works</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-[2.1rem]">
              Three roles, one connected workflow
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              Every account has a single, clearly defined role. Public sign-up creates customer accounts only;
              operator accounts are issued by administrators.
            </p>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {ROLES.map((role) => (
              <div key={role.title} className="flex flex-col rounded-3xl border border-line bg-cream/60 p-6 sm:p-7">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-forest text-[#C9F26B]">
                  <role.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-ink">{role.title}</h3>
                <ul className="mt-4 space-y-3">
                  {role.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-5 pt-16 sm:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-forest px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-[2.1rem]">Start recycling with SmartWaste today</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-white/70">
                Create a customer account, pick your waste categories and choose a pickup slot that suits you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn h-12 min-h-0 gap-2 rounded-full border-0 bg-[#C9F26B] px-6 text-sm font-semibold text-[#0C2B22] hover:bg-[#b9e75a]">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="btn h-12 min-h-0 rounded-full border border-white/20 bg-white/5 px-6 text-sm text-white hover:bg-white/10">
                Explore services
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
