import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { FullPageLoader } from "@/components/ui/Skeleton";

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader label="Loading the admin workspace…" />}>
      <RoleGuard role="admin">
        <DashboardShell role="admin">{children}</DashboardShell>
      </RoleGuard>
    </Suspense>
  );
}
