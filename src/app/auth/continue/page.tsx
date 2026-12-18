"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient, type SessionUser } from "@/lib/auth-client";
import { FullPageLoader } from "@/components/ui/Skeleton";
import { ROLE_HOME } from "@/lib/constants";

/** Landing spot after OAuth sign-in — sends each role to its own workspace. */
export default function AuthContinuePage() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const user = session?.user as SessionUser | undefined;

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    router.replace(ROLE_HOME[user.role] || "/dashboard");
  }, [isPending, user, router]);

  return <FullPageLoader label="Signing you in…" />;
}
