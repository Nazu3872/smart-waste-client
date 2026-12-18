import { Suspense } from "react";
import AdminRequestClient from "./AdminRequestClient";

function DetailFallback() {
  return (
    <div className="space-y-6">
      <div className="skeleton-shimmer h-4 w-40 rounded-lg" />
      <div className="surface-card space-y-3 p-6">
        <div className="skeleton-shimmer h-7 w-56 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-72 rounded-lg" />
        <div className="skeleton-shimmer h-16 w-full rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div className="surface-card space-y-4 p-6">
          <div className="skeleton-shimmer h-5 w-40 rounded-lg" />
          <div className="skeleton-shimmer h-48 w-full rounded-xl" />
        </div>
        <div className="surface-card space-y-4 p-6">
          <div className="skeleton-shimmer h-5 w-40 rounded-lg" />
          <div className="skeleton-shimmer h-32 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function AdminRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<DetailFallback />}>
      <AdminRequestClient params={params} />
    </Suspense>
  );
}
