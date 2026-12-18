import { Suspense } from "react";
import type { Metadata } from "next";
import RegisterClient from "./RegisterClient";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free SmartWaste customer account to schedule doorstep waste pickups and track recycling.",
};

function RegisterFallback() {
  return (
    <div className="w-full">
      <div className="skeleton-shimmer h-8 w-56 rounded-lg" />
      <div className="skeleton-shimmer mt-3 h-4 w-72 rounded-lg" />
      <div className="mt-8 space-y-4">
        <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterFallback />}>
      <RegisterClient />
    </Suspense>
  );
}
