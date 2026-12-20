import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { ConfirmProvider } from "@/components/ui/ConfirmProvider";
import { ChatWidget } from "@/components/chat/ChatWidget";

export const metadata: Metadata = {
  title: {
    default: "SmartWaste — Smart Waste Collection & Recycling",
    template: "%s · SmartWaste",
  },
  description:
    "Request doorstep waste pickup, pay securely per kg and follow every item from collection to recycling with SmartWaste.",
  applicationName: "SmartWaste",
};

export const viewport: Viewport = {
  themeColor: "#0C2B22",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Sora:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased">
        <ConfirmProvider>{children}</ConfirmProvider>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{ style: { fontFamily: '"DM Sans", sans-serif' } }}
        />
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
      </body>
    </html>
  );
}
