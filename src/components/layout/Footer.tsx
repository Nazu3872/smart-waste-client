"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Leaf, Mail, MapPin, Phone, Recycle, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { label: "SmartWaste on X", href: "https://x.com", icon: XIcon },
  { label: "SmartWaste on Facebook", href: "https://facebook.com", icon: FacebookIcon },
  { label: "SmartWaste on Instagram", href: "https://instagram.com", icon: InstagramIcon },
];

export function Footer() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;
    api<Category[]>("/api/public/categories?limit=6", { auth: false })
      .then((data) => {
        if (active) setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-white">
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C9F26B]/10 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.35fr_0.85fr_0.95fr_0.9fr_1.05fr] lg:gap-8">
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
          <div className="mt-5 flex items-center gap-2.5">
            {SOCIAL_LINKS.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  title={social.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-white/75 transition hover:border-[#C9F26B]/50 hover:bg-[#C9F26B] hover:text-[#0C2B22]"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              );
            })}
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
            <li>
              <Link href="/live-chat" className="inline-flex items-center gap-1.5 transition hover:text-[#C9F26B]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" /> Live Chat with EcoBot
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Waste Categories</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <li key={cat._id}>
                  <Link
                    href={`/waste-categories?category=${cat._id}`}
                    className="transition hover:text-[#C9F26B]"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link href="/waste-categories" className="transition hover:text-[#C9F26B]">
                  Browse all categories
                </Link>
              </li>
            )}
            <li className="pt-1">
              <Link
                href="/waste-categories"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C9F26B] hover:underline"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-semibold text-white">Account</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/login" className="transition hover:text-[#C9F26B]">
                Login
              </Link>
            </li>
            <li>
              <Link href="/register" className="transition hover:text-[#C9F26B]">
                Register
              </Link>
            </li>
            <li>
              <Link href="/dashboard/request-pickup" className="transition hover:text-[#C9F26B]">
                Request a pickup
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="transition hover:text-[#C9F26B]">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition hover:text-[#C9F26B]">
                Terms &amp; Conditions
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
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-5 py-5 text-xs text-white/50 sm:flex-row sm:px-8">
          <p>© SmartWaste. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link href="/privacy" className="transition hover:text-[#C9F26B]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition hover:text-[#C9F26B]">
              Terms &amp; Conditions
            </Link>
            <Link href="/credits" className="transition hover:text-[#C9F26B]">
              Photo credits
            </Link>
            <span className="hidden sm:inline">Cleaner neighbourhoods, one pickup at a time.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
