import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { LiveChatWidget } from "@/components/chat/LiveChatWidget";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <Suspense fallback={<div className="h-20 border-b border-line bg-cream" />}>
        <Navbar />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      <Suspense fallback={null}>
        <LiveChatWidget />
      </Suspense>
    </div>
  );
}
