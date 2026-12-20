"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, LayoutDashboard, LogOut, Menu, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "./Logo";
import { clearApiToken, getErrorMessage } from "@/lib/api";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { ROLE_HOME } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Categories" },
  { href: "/live-chat", label: "Live Chat" },
];

const PROFILE_HREF: Record<SessionUser["role"], string> = {
  customer: "/dashboard/profile",
  operator: "/operator/profile",
  admin: "/admin/profile",
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearApiToken();
      toast.success("Signed out successfully");
      setMenuOpen(false);
      setOpen(false);
      router.replace("/login");
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSigningOut(false);
    }
  };

  const displayName = user?.name || "Account";
  const profileHref = user ? PROFILE_HREF[user.role] || "/dashboard/profile" : "/login";

  const avatar = (size: "sm" | "md" = "sm") => {
    const cls = size === "md" ? "h-10 w-10" : "h-8 w-8";
    if (user?.image) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.image} alt="" className={cn(cls, "shrink-0 rounded-full object-cover")} />
      );
    }
    return (
      <span className={cn(cls, "grid shrink-0 place-items-center rounded-full bg-forest font-display text-[11px] font-bold text-lime-brand")}>
        {initials(displayName)}
      </span>
    );
  };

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
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition",
                  active ? "bg-forest text-lime-brand shadow-sm" : "text-ink/75 hover:bg-cream hover:text-ink"
                )}
              >
                {link.href === "/live-chat" ? (
                  <span
                    className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-[#C9F26B]" : "bg-emerald-500")}
                    aria-hidden="true"
                  />
                ) : null}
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
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5 text-left transition hover:bg-cream"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Profile menu"
                >
                  {avatar()}
                  <span className="hidden max-w-[120px] truncate text-xs font-semibold text-ink md:block">{displayName}</span>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition", menuOpen && "rotate-180")} />
                </button>

                {menuOpen ? (
                  <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
                    <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
                      {avatar()}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link
                        href={profileHref}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-cream"
                      >
                        <UserRound className="h-4 w-4 text-muted" /> Profile
                      </Link>
                      <button
                        type="button"
                        onClick={() => void signOut()}
                        disabled={signingOut}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <LogOut className="h-4 w-4" /> {signingOut ? "Signing out…" : "Logout"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost h-10 min-h-0 rounded-full px-4 text-sm">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary h-10 min-h-0 gap-1.5 rounded-full px-5 text-sm shadow-none">
                Register <ArrowRight className="h-4 w-4" />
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
                      "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition",
                      active ? "bg-forest text-lime-brand" : "text-ink hover:bg-white"
                    )}
                  >
                    {link.href === "/live-chat" ? (
                      <span
                        className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-[#C9F26B]" : "bg-emerald-500")}
                        aria-hidden="true"
                      />
                    ) : null}
                    {link.label}
                  </Link>
                );
              })}
              <div className="flex flex-col gap-2 border-t border-line pt-4">
                {user ? (
                  <>
                    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3 py-2.5">
                      {avatar("md")}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                      </div>
                    </div>
                    <Link href={ROLE_HOME[user.role] || "/dashboard"} className="btn btn-primary rounded-full">
                      <LayoutDashboard className="h-4 w-4" /> Go to dashboard
                    </Link>
                    <Link href={profileHref} className="btn btn-outline rounded-full border-line bg-white">
                      <UserRound className="h-4 w-4" /> Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      disabled={signingOut}
                      className="btn btn-ghost rounded-full text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" /> {signingOut ? "Signing out…" : "Logout"}
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="btn btn-outline rounded-full border-line bg-white">
                      Login
                    </Link>
                    <Link href="/register" className="btn btn-primary rounded-full">
                      Register <ArrowRight className="h-4 w-4" />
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
