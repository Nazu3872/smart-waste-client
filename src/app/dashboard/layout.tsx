import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { FullPageLoader } from "@/components/ui/Skeleton";

export default function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader label="Loading your dashboard…" />}>
      <RoleGuard role="customer">
        <DashboardShell role="customer">{children}</DashboardShell>
      </RoleGuard>
    </Suspense>
  );
}
