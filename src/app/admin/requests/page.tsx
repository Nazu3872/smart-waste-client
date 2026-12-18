import { Suspense } from "react";
import AdminRequestsClient from "./AdminRequestsClient";

function RequestsFallback() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton-shimmer h-7 w-56 rounded-lg" />
        <div className="skeleton-shimmer h-4 w-96 max-w-full rounded-lg" />
      </div>
      <div className="surface-card space-y-3 p-4">
        <div className="skeleton-shimmer h-11 w-full rounded-full" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-shimmer h-11 w-full rounded-full" />
          ))}
        </div>
      </div>
      <div className="surface-card space-y-3 p-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton-shimmer h-12 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export default function AdminRequestsPage() {
  return (
    <Suspense fallback={<RequestsFallback />}>
      <AdminRequestsClient />
    </Suspense>
  );
}
