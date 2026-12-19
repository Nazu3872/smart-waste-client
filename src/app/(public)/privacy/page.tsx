import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — SmartWaste",
  description: "How SmartWaste collects, uses and protects your personal and pickup information.",
};

const SECTIONS = [
  {
    title: "1. Information we collect",
    body: "When you create an account or request a pickup we collect your name, email address, phone number and profile photo if you choose to upload one. For each pickup request we store the service area, pickup address, preferred date and time slot, the waste categories and estimated weights you submit, and the actual weights and recycling records our operators add after collection.",
  },
  {
    title: "2. Payment information",
    body: "Online payments are processed by our payment gateway partners (Stripe or SSLCommerz). We never store full card numbers or wallet credentials on SmartWaste servers. We only keep the payment reference, amount, currency and status needed to mark your request as paid and to show your payment history.",
  },
  {
    title: "3. How we use your information",
    body: "Your information is used to create and secure your account, assign an operator to your pickup, calculate the final fee from the saved per-kg price, send pickup and payment notifications, and show you the recycling progress of each item. Administrators use aggregated, non-identifying platform statistics to plan service coverage.",
  },
  {
    title: "4. Photos and uploaded files",
    body: "Category images, profile photos and pickup proof photos are hosted through our image hosting provider (ImgBB). Only the files you or our operators upload are stored, and they are used solely to operate the pickup and recycling workflow.",
  },
  {
    title: "5. Data sharing",
    body: "We do not sell your personal data. Your name, phone number and pickup address are shared only with the operator assigned to your request and with SmartWaste administrators for coordination and support. Payment details are shared with the selected payment gateway to complete your transaction.",
  },
  {
    title: "6. Data security",
    body: "Passwords are stored as secure hashes by our authentication provider and are never visible to our team. Every API request is checked against your signed-in session and role, so customers only see their own requests, operators only see assigned requests, and administrative tools are restricted to administrator accounts.",
  },
  {
    title: "7. Your choices",
    body: "You can update your name, phone number and profile photo from your profile page at any time. If you would like your account reviewed, deactivated or your personal data corrected, contact us at support@smartwaste.com from the email address linked to your account.",
  },
  {
    title: "8. Contact us",
    body: "Questions about this Privacy Policy can be sent to support@smartwaste.com or +880 1700-000000. We may update this policy as the platform grows and will always publish the latest version on this page.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-14 sm:px-8 lg:py-20">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
        <ShieldCheck className="h-3.5 w-3.5" /> Legal
      </span>
      <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
        Privacy Policy
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
        This policy explains what information SmartWaste collects, why we collect it and how we keep it safe while
        arranging doorstep waste pickups, payments and recycling tracking.
      </p>
      <p className="mt-2 text-xs text-muted">Last updated: December 2026</p>

      <div className="mt-10 space-y-5">
        {SECTIONS.map((section) => (
          <section key={section.title} className="surface-card p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold text-ink">{section.title}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>

      <Link href="/" className="btn btn-outline mt-8 h-11 min-h-0 gap-2 rounded-full border-line bg-white text-sm text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>
    </div>
  );
}
