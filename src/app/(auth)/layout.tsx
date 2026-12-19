import Link from "next/link";
import { CheckCircle2, Leaf, Recycle, ShieldCheck, Truck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

const POINTS = [
  { icon: Truck, title: "Doorstep pickup on your schedule", text: "Choose a date and time slot — we confirm it with an assigned operator." },
  { icon: ShieldCheck, title: "Pay only after weighing", text: "Secure Stripe or SSLCommerz payments once the final fee from actual weights is ready." },
  { icon: Recycle, title: "Follow every item to recycling", text: "See recyclable and non-recyclable results for each category you send." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      <aside className="relative hidden overflow-hidden bg-forest p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 top-16 h-80 w-80 rounded-full bg-[#C9F26B]/15 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />

        <div className="relative">
          <Logo variant="light" />
        </div>

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#C9F26B]">
            <Leaf className="h-3.5 w-3.5" /> Smart Waste Collection &amp; Recycling
          </span>
          <h2 className="mt-5 font-display text-[2.3rem] font-bold leading-[1.12] tracking-tight xl:text-[2.65rem]">
            Cleaner neighbourhoods start at your doorstep.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/65">
            Book a pickup, see exactly how your fee is calculated, and track your waste from collection to recycling.
          </p>

          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p.title} className="flex items-start gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.07] text-[#C9F26B]">
                  <p.icon className="h-[18px] w-[18px]" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{p.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-white/55">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-white/45">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#C9F26B]" />
          Trusted by households, operators and recycling partners across Bangladesh
        </div>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
          <Link href="/" className="btn btn-ghost btn-sm rounded-full">
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
        <p className="text-center text-xs text-muted">© SmartWaste. All rights reserved.</p>
      </main>
    </div>
  );
}
