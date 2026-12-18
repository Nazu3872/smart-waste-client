"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { FullPageLoader } from "@/components/ui/Skeleton";
import type { Role } from "@/lib/types";

/**
 * Client-side role guard for dashboard layouts.
 * - Not signed in → redirected to /login (with a safe return path)
 * - Signed in with another role → redirected to /access-denied
 * The Express API independently verifies the JWT + role + ownership on every request.
 */
export function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const user = session?.user as SessionUser | undefined;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      const redirect = pathname && pathname.startsWith("/") ? pathname : "";
      router.replace(redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login");
      return;
    }
    if (user.role !== role) {
      router.replace("/access-denied");
    }
  }, [isPending, user, role, router, pathname]);

  if (isPending) return <FullPageLoader label="Checking your session…" />;
  if (!user || user.role !== role) return <FullPageLoader label="Redirecting…" />;

  return <>{children}</>;
}
