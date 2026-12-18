import { Suspense } from "react";
import PaymentResultClient from "./PaymentResultClient";

function ResultFallback() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="surface-card space-y-4 p-8">
        <div className="skeleton-shimmer mx-auto h-16 w-16 rounded-full" />
        <div className="skeleton-shimmer mx-auto h-7 w-56 rounded-lg" />
        <div className="skeleton-shimmer mx-auto h-4 w-72 rounded-lg" />
        <div className="skeleton-shimmer mx-auto h-24 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<ResultFallback />}>
      <PaymentResultClient />
    </Suspense>
  );
}
