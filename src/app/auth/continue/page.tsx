"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { FullPageLoader } from "@/components/ui/Skeleton";
import { safeRoleRedirect } from "@/lib/redirect";

function AuthContinueInner() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const user = session?.user as SessionUser | undefined;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace(redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login");
      return;
    }
    router.replace(safeRoleRedirect(redirectParam, user.role));
  }, [isPending, user, router, redirectParam]);

  return <FullPageLoader label="Signing you in…" />;
}

/** Landing spot after OAuth sign-in — returns to a safe destination or the role's workspace. */
export default function AuthContinuePage() {
  return (
    <Suspense fallback={<FullPageLoader label="Signing you in…" />}>
      <AuthContinueInner />
    </Suspense>
  );
}
