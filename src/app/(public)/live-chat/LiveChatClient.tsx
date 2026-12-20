"use client";

import Link from "next/link";
import { Bot, CheckCircle2, LogIn, MessageCircle, Sparkles, UserPlus } from "lucide-react";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { ROLE_HOME } from "@/lib/constants";
import { EcoBotChat } from "@/components/chat/EcoBotChat";
import { FullPageLoader } from "@/components/ui/Skeleton";

const HIGHLIGHTS = [
  "How to sort plastic, paper, glass, metal, organic and e-waste",
  "Cleaning and preparing recyclables for doorstep pickup",
  "Home composting and everyday waste reduction tips",
  "How SmartWaste pickup, weighing and pricing work",
];

export function LiveChatClient() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;

  if (isPending) {
    return <FullPageLoader label="Opening Live Chat…" />;
  }

  if (user) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
        <EcoBotChat
          title="Live Chat with EcoBot"
          description="Ask SmartWaste's AI recycling assistant about sorting, preparing recyclables, composting and how pickups work."
          dashboardHref={ROLE_HOME[user.role] || "/dashboard"}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
      <div className="grid overflow-hidden rounded-[2rem] border border-line bg-white shadow-xl shadow-forest/5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="p-7 sm:p-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#0F6B46]/20 bg-emerald-50/60 px-3.5 py-1.5 text-xs font-semibold text-[#0F6B46]">
            <MessageCircle className="h-3.5 w-3.5" /> Live Chat · EcoBot online
          </span>
          <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-4xl">
            Questions about recycling? <span className="text-[#0F6B46]">Chat with EcoBot.</span>
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
            EcoBot is SmartWaste&apos;s AI assistant for waste sorting, composting and pickup guidance. Sign in with
            your SmartWaste account to open the chat — it usually replies in a few seconds.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login?redirect=%2Flive-chat"
              className="btn btn-primary h-12 min-h-0 gap-2 rounded-full px-6 text-sm shadow-lg shadow-emerald-900/15"
            >
              <LogIn className="h-4 w-4" /> Sign in to chat
            </Link>
            <Link
              href="/register?redirect=%2Flive-chat"
              className="btn h-12 min-h-0 gap-2 rounded-full border border-line bg-white px-6 text-sm text-ink shadow-none hover:bg-cream"
            >
              <UserPlus className="h-4 w-4" /> Create an account
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Works with every SmartWaste account — customer, operator or admin. New here? Use the demo customer
            account on the sign-in page.
          </p>
        </div>

        <div className="relative overflow-hidden bg-forest p-7 text-white sm:p-10">
          <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#C9F26B]/15 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-[#C9F26B] text-forest">
                <Bot className="h-5 w-5" />
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-forest bg-emerald-400"
                  aria-hidden="true"
                />
              </span>
              <div>
                <p className="font-display text-sm font-bold">EcoBot</p>
                <p className="text-[11px] text-white/60">SmartWaste AI recycling assistant · online</p>
              </div>
            </div>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#C9F26B]/85">Ask about</p>
            <ul className="mt-3 space-y-3">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-white/80">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C9F26B]" /> {item}
                </li>
              ))}
            </ul>
            <p className="mt-7 flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-xs leading-relaxed text-white/60">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9F26B]" />
              EcoBot gives general recycling guidance. For your live request status, fees and payments, always check
              your SmartWaste dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
