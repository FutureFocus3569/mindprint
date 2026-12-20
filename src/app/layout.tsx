import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/unbounded";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/sora";
import "@fontsource-variable/manrope";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileTabBar } from "@/components/MobileTabBar";
import { COMFORT_BOOT_SCRIPT } from "@/lib/comfort";

export const metadata: Metadata = {
  title: {
    default: "Mindprint: discover the uniqueness of your mind",
    template: "%s · Mindprint",
  },
  description:
    "Explore how people think, sense and imagine differently, and make a Mindprint that is entirely yours. No diagnosis needed.",
  applicationName: "Mindprint",
  appleWebApp: { capable: true, title: "Mindprint", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-brand="aurora" data-theme="dark" suppressHydrationWarning className="h-full antialiased">
      <head>
        {/* Applies saved comfort settings before first paint, so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: COMFORT_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col pb-20 md:pb-0">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface-solid focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <div id="main" className="flex-1">
          {children}
        </div>
        <SiteFooter />
        <MobileTabBar />
      </body>
    </html>
  );
}
