import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions — SmartWaste",
  description: "The terms that apply when you use the SmartWaste waste pickup and recycling platform.",
};

const SECTIONS = [
  {
    title: "1. Using SmartWaste",
    body: "SmartWaste connects customers with waste collection operators and partner recycling centers. By registering or requesting a pickup you agree to provide accurate contact and address details, to only submit waste categories shown as active, and to use the platform for lawful household or commercial recyclable waste.",
  },
  {
    title: "2. Accounts and roles",
    body: "Public registration creates a customer account only. Operator accounts are created and managed by SmartWaste administrators, and roles cannot be changed by users themselves. You are responsible for keeping your login credentials secure and for all activity that happens under your account.",
  },
  {
    title: "3. Pricing and estimates",
    body: "Each active waste category displays a price per kilogram. When you submit a request, that price is saved with each item for that request. The estimate shown at submission is based on your estimated weights; the final fee is calculated after collection as actual weight × the saved price per kilogram.",
  },
  {
    title: "4. Scheduling, collection and cancellation",
    body: "After an administrator approves your request and assigns an operator, the operator confirms a pickup date and time slot. You may cancel your own request while it is Requested, Approved or Scheduled. Once waste has been collected and weighed, the request can no longer be cancelled because collection and fee records already exist.",
  },
  {
    title: "5. Payments",
    body: "Payment becomes available after collection, once the operator records actual weights and confirms the final fee. Payments are handled by Stripe and verified on our server before a request is marked Paid. A request is only treated as paid after server-side verification; screenshots or client-side confirmations are not sufficient.",
  },
  {
    title: "6. Recycling records and completion",
    body: "After payment, the assigned operator processes every item and records recyclable and non-recyclable weights that add up to the actual collected weight; items can optionally be linked to an active partner recycling center. A request is marked Completed once all items have been processed and the recycling is confirmed.",
  },
  {
    title: "7. Acceptable use",
    body: "You agree not to submit hazardous or prohibited material outside the listed categories, not to attempt to access other users' accounts or requests, and not to misuse the platform, its APIs or the EcoBot assistant. We may reject or cancel a request that appears fraudulent or unsafe.",
  },
  {
    title: "8. Changes and contact",
    body: "We may update these terms as the platform evolves; the latest version will always be published on this page. For questions about these Terms & Conditions contact support@smartwaste.com or +880 1700-000000.",
  },
];

export default function TermsAndConditionsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-14 sm:px-8 lg:py-20">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
        <FileText className="h-3.5 w-3.5" /> Legal
      </span>
      <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
        Terms &amp; Conditions
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
        These terms govern your use of SmartWaste — from creating an account and scheduling a pickup to paying online
        and tracking the recycling of every item.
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
