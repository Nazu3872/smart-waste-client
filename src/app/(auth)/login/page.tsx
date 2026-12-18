import { Suspense } from "react";
import type { Metadata } from "next";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your SmartWaste customer, operator or administrator account.",
};

function LoginFallback() {
  return (
    <div className="w-full">
      <div className="skeleton-shimmer h-8 w-40 rounded-lg" />
      <div className="skeleton-shimmer mt-3 h-4 w-64 rounded-lg" />
      <div className="mt-8 space-y-4">
        <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-xl" />
        <div className="skeleton-shimmer h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginClient />
    </Suspense>
  );
}
