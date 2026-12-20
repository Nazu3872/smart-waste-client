"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Factory,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackagePlus,
  Recycle,
  Tags,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { clearApiToken, getErrorMessage } from "@/lib/api";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/constants";
import type { Role } from "@/lib/types";
import { cn, initials } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/request-pickup", label: "Request Pickup", icon: PackagePlus },
    { href: "/dashboard/requests", label: "My Requests", icon: ClipboardList },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/assistant", label: "AI Assistant", icon: Bot },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  operator: [
    { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/operator/requests", label: "Assigned Requests", icon: ClipboardList },
    { href: "/operator/recycling", label: "Recycling", icon: Recycle },
    { href: "/live-chat", label: "Live Chat", icon: Bot },
    { href: "/operator/profile", label: "Profile", icon: UserRound },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/requests", label: "Requests", icon: ClipboardList },
    { href: "/admin/categories", label: "Waste Categories", icon: Tags },
    { href: "/admin/operators", label: "Operators", icon: Users },
    { href: "/admin/areas", label: "Service Areas", icon: MapPin },
    { href: "/admin/recycling-centers", label: "Recycling Centers", icon: Factory },
    { href: "/live-chat", label: "Live Chat", icon: Bot },
    { href: "/admin/profile", label: "Profile", icon: UserRound },
  ],
};

const ROLE_TAGLINE: Record<Role, string> = {
  customer: "Schedule pickups, pay securely and track recycling.",
  operator: "Collect waste, record weights and process recycling.",
  admin: "Manage the platform, operators and recycling network.",
};

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = session?.user as SessionUser | undefined;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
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

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearApiToken();
      toast.success("Signed out successfully");
      router.replace("/login");
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSigningOut(false);
    }
  };

  const items = NAV[role];
  const profileHref =
    role === "customer" ? "/dashboard/profile" : role === "operator" ? "/operator/profile" : "/admin/profile";
  const showEcoBot = role === "customer" && pathname !== "/dashboard/assistant";
  const displayName = user?.name || ROLE_LABEL[role];
  const displayEmail = user?.email || "";

  const sidebar = (
    <div className="flex h-full flex-col bg-forest text-white">
      <div className="flex items-center justify-between px-5 pb-4 pt-6">
        <Logo variant="light" href="/" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="grid h-9 w-9 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-5 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C9F26B]/85">{ROLE_LABEL[role]} workspace</p>
        <p className="mt-1 text-xs leading-relaxed text-white/60">{ROLE_TAGLINE[role]}</p>
      </div>

      <nav className="hide-scrollbar mt-5 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard navigation">
        {items.map((item) => {
          const active = isActive(pathname || "", item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-[#C9F26B] text-[#0C2B22] shadow-[0_8px_20px_-10px_rgba(201,242,107,0.7)]"
                  : "text-white/70 hover:bg-white/[0.07] hover:text-white"
              )}
            >
              <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-[#0C2B22]" : "text-white/55 group-hover:text-[#C9F26B]")} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-white/10 px-4 pb-5 pt-4">
        <div className="flex items-center gap-3">
          {user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/15" />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#C9F26B] font-display text-sm font-bold text-forest">
              {initials(displayName)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{displayName}</p>
            <p className="truncate text-[11px] text-white/50">{displayEmail}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Link
            href="/"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-[11px] font-medium text-white/65 transition hover:bg-white/[0.07] hover:text-white"
          >
            Back to website
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-[11px] font-medium text-white/65 transition hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" /> {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <div className="absolute inset-0 bg-[#081914]/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[280px] max-w-[86vw] shadow-2xl"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {sidebar}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="flex min-h-screen flex-col lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-cream/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-cream lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F6B46]">{ROLE_LABEL[role]} portal</p>
              <p className="truncate text-sm font-semibold text-ink">
                {items.find((i) => isActive(pathname || "", i))?.label ?? ROLE_LABEL[role]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5 text-left transition hover:bg-cream"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                {user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-forest font-display text-[11px] font-bold text-lime-brand">
                    {initials(displayName)}
                  </span>
                )}
                <span className="hidden max-w-[130px] truncate text-xs font-semibold text-ink sm:block">{displayName}</span>
                <ChevronDown className={cn("h-3.5 w-3.5 text-muted transition", menuOpen && "rotate-180")} />
              </button>

              {menuOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                    <p className="truncate text-xs text-muted">{displayEmail}</p>
                  </div>
                  <div className="p-1.5">
                    {profileHref ? (
                      <Link
                        href={profileHref}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-cream"
                      >
                        <UserRound className="h-4 w-4 text-muted" /> Profile
                      </Link>
                    ) : null}
                    <Link
                      href={ROLE_HOME[role]}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-cream"
                    >
                      <LayoutDashboard className="h-4 w-4 text-muted" /> My dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" /> {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {showEcoBot ? (
        <Link
          href="/dashboard/assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-forest py-3 pl-3 pr-4 text-sm font-semibold text-white shadow-xl shadow-forest/30 transition hover:-translate-y-0.5 hover:bg-forest-800"
          aria-label="Open EcoBot AI assistant"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-lime-brand text-forest">
            <Bot className="h-[18px] w-[18px]" />
          </span>
          <span className="hidden sm:inline">Ask EcoBot</span>
        </Link>
      ) : null}
    </div>
  );
}
