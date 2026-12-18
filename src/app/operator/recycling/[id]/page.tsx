import { Suspense } from "react";
import OperatorRecyclingClient from "./OperatorRecyclingClient";

function RecyclingFallback() {
  return (
    <div className="space-y-6">
      <div className="skeleton-shimmer h-4 w-40 rounded-lg" />
      <div className="surface-card space-y-3 p-6">
        <div className="skeleton-shimmer h-7 w-56 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-72 rounded-lg" />
        <div className="skeleton-shimmer h-2 w-full max-w-sm rounded-full" />
      </div>
      <div className="surface-card space-y-4 p-6">
        <div className="skeleton-shimmer h-5 w-44 rounded-lg" />
        <div className="skeleton-shimmer h-48 w-full rounded-2xl" />
        <div className="skeleton-shimmer h-48 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function OperatorRecyclingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<RecyclingFallback />}>
      <OperatorRecyclingClient params={params} />
    </Suspense>
  );
}
