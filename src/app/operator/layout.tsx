import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { FullPageLoader } from "@/components/ui/Skeleton";

export default function OperatorDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader label="Loading the operator workspace…" />}>
      <RoleGuard role="operator">
        <DashboardShell role="operator">{children}</DashboardShell>
      </RoleGuard>
    </Suspense>
  );
}
