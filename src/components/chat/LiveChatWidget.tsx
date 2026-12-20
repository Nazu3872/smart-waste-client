"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

/**
 * Floating Live Chat launcher shown on every public page.
 * Opens the EcoBot chat page; guests are asked to sign in there.
 */
export function LiveChatWidget() {
  const pathname = usePathname();
  if (pathname === "/live-chat") return null;

  return (
    <Link
      href="/live-chat"
      aria-label="Open Live Chat with EcoBot"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-full border border-white/10 bg-forest py-2.5 pl-2.5 pr-5 text-left text-white shadow-2xl shadow-forest/30 transition hover:-translate-y-0.5 hover:bg-forest-800"
    >
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#C9F26B] text-forest">
        <MessageCircle className="h-5 w-5" />
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-forest bg-emerald-400"
          aria-hidden="true"
        />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-sm font-bold leading-tight">Live Chat</span>
        <span className="block text-[11px] leading-tight text-white/65">EcoBot · online</span>
      </span>
    </Link>
  );
}
