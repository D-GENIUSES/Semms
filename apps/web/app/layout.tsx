import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { OfflineIndicator } from "@/components/offline-indicator";
import { ViewportLock } from "@/components/viewport-lock";
import { SplashGate } from "@/components/shell/splash-gate";
import { getAppVersion } from "@/lib/app-version";
import { THEME_BOOTSTRAP, THEME_COLORS } from "@/lib/theme-bootstrap";
import { LAUNCH_BOOTSTRAP } from "@/lib/launch-session.mjs";
import { startupImages } from "@/lib/startup-images";
import localFont from "next/font/local";
import { ThemeSync } from "@/components/theme";
import { Providers } from "./providers";
import "./globals.css";
import "./look.css";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { socialMetadata } from "@/lib/social-preview";

// Reddit Sans (SIL Open Font License, see fonts/OFL.txt), served from our own site.
const redditSans = localFont({ src: "./fonts/reddit-sans.woff2", weight: "200 900", variable: "--font-reddit-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Senns", template: "%s · Senns" },
  description: SITE_DESCRIPTION,
  applicationName: "Senns",
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(SITE_URL),
  verification: { google: "-pTEF3WmHVIBlSQ5aZ7fS2rEyPDtTjB1iO8KpiGIYjY" },
  robots: { index: false, follow: true },
  ...socialMetadata("Senns", SITE_DESCRIPTION, "/"),
  appleWebApp: {
    capable: true,
    title: "Senns",
    statusBarStyle: "default",
    startupImage: startupImages.map(({ url, media }) => ({ url: `${url}?v=8`, media })),
  },
  icons: {
    icon: [{ url: "/icons/app-white-on-blue-v1-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/app-white-on-blue-v1-180.png", sizes: "180x180", type: "image/png" }],
  },
};

// Keep the installed app at its native scale.
export const viewport: Viewport = {
  themeColor: THEME_COLORS.light,
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // Browser extensions may add attributes to <html> before React hydrates.
    <html lang="en" className={redditSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <style>{'html{background:#fff}@media screen{html[data-theme="dark"]{background:#1b1d20}}[data-semms-splash="blue-orbit"]{display:none}html[data-semms-launch="cold"],html[data-semms-launch="cold"] body{background:#fff!important}html[data-semms-launch="cold"][data-theme="dark"],html[data-semms-launch="cold"][data-theme="dark"] body{background:#111214!important}html[data-semms-launch="cold"] [data-semms-splash="blue-orbit"]{display:grid}'}</style>
        <script dangerouslySetInnerHTML={{ __html: LAUNCH_BOOTSTRAP }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-control focus:bg-surface-card focus:px-4 focus:py-3 focus:font-semibold focus:text-brand-primary focus:shadow-raised"
        >
          Skip to main content
        </a>
        <SplashGate>
          <Providers appVersion={getAppVersion()}>
            <ThemeSync />
            <ViewportLock />
            <OfflineIndicator />
            {children}
          </Providers>
        </SplashGate>
      </body>
    </html>
  );
}
