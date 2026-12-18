"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { ROLE_HOME } from "@/lib/constants";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Waste Categories" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 rounded-full border border-line bg-white/70 p-1 lg:flex" aria-label="Main navigation">
          {LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname === link.href || pathname?.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition",
                  active ? "bg-forest text-lime-brand shadow-sm" : "text-ink/75 hover:bg-cream hover:text-ink"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {isPending ? (
            <div className="skeleton-shimmer h-10 w-28 rounded-full" />
          ) : user ? (
            <>
              <Link
                href={ROLE_HOME[user.role] || "/dashboard"}
                className="btn btn-primary h-10 min-h-0 gap-2 rounded-full px-5 text-sm shadow-none"
              >
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost h-10 min-h-0 rounded-full px-4 text-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary h-10 min-h-0 gap-1.5 rounded-full px-5 text-sm shadow-none">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="overflow-hidden border-t border-line bg-cream/95 backdrop-blur lg:hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="mx-auto w-full max-w-7xl space-y-1 px-5 py-4 sm:px-8">
              {LINKS.map((link) => {
                const active = link.href === "/" ? pathname === "/" : pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "block rounded-xl px-4 py-2.5 text-sm font-medium transition",
                      active ? "bg-forest text-lime-brand" : "text-ink hover:bg-white"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <div className="flex flex-col gap-2 border-t border-line pt-4">
                {user ? (
                  <Link href={ROLE_HOME[user.role] || "/dashboard"} className="btn btn-primary rounded-full">
                    <LayoutDashboard className="h-4 w-4" /> Go to dashboard
                  </Link>
                ) : (
                  <>
                    <Link href="/login" className="btn btn-outline rounded-full border-line bg-white">
                      Sign in
                    </Link>
                    <Link href="/register" className="btn btn-primary rounded-full">
                      Get started <ArrowRight className="h-4 w-4" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
