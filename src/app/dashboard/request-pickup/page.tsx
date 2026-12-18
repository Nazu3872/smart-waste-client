import { Suspense } from "react";
import RequestPickupClient from "./RequestPickupClient";

function PickupFallback() {
  return (
    <div className="space-y-6">
      <div className="skeleton-shimmer h-8 w-56 rounded-lg" />
      <div className="skeleton-shimmer h-4 w-80 rounded-lg" />
      <div className="skeleton-shimmer h-16 w-full rounded-2xl" />
      <div className="surface-card space-y-4 p-6">
        <div className="skeleton-shimmer h-5 w-40 rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton-shimmer h-36 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function RequestPickupPage() {
  return (
    <Suspense fallback={<PickupFallback />}>
      <RequestPickupClient />
    </Suspense>
  );
}
