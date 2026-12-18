import Link from "next/link";
import { Leaf, Mail, MapPin, Phone, Recycle, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-white">
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C9F26B]/10 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr] lg:gap-8">
        <div>
          <Logo variant="light" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            SmartWaste makes doorstep waste collection simple — transparent per-kg pricing, secure online payments and
            full visibility from pickup to recycling.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/75">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C9F26B]" /> Verified payments
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/75">
              <Recycle className="h-3.5 w-3.5 text-[#C9F26B]" /> Tracked recycling
            </span>
          </div>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Platform</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/" className="transition hover:text-[#C9F26B]">
                Home
              </Link>
            </li>
            <li>
              <Link href="/about" className="transition hover:text-[#C9F26B]">
                About us
              </Link>
            </li>
            <li>
              <Link href="/services" className="transition hover:text-[#C9F26B]">
                Services &amp; pricing
              </Link>
            </li>
            <li>
              <Link href="/waste-categories" className="transition hover:text-[#C9F26B]">
                Waste categories
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Account</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/login" className="transition hover:text-[#C9F26B]">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition hover:text-[#C9F26B]">
                Create a customer account
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition hover:text-[#C9F26B]">
                Request a pickup
              </Link>
            </li>
          </ul>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-white/45">
            <Leaf className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9F26B]" />
            Customer sign-up is self-service. Operator accounts are created by SmartWaste administrators only.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/65">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" /> Dhaka, Bangladesh
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" />
              <a href="mailto:support@smartwaste.com" className="transition hover:text-[#C9F26B]">
                support@smartwaste.com
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" /> +880 1700-000000
            </li>
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-white/50 sm:flex-row sm:px-8">
          <p>© SmartWaste. All rights reserved.</p>
          <p>Cleaner neighbourhoods, one pickup at a time.</p>
        </div>
      </div>
    </footer>
  );
}
