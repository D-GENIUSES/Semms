import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "") ?? "https://*.supabase.co";
const isDev = process.env.NODE_ENV === "development";

// Allowed only once each service is switched on by its hosting setting.
const sentryHost = process.env.NEXT_PUBLIC_SENTRY_DSN ? ` ${new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin}` : "";
const usesOneSignal = Boolean(process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID);

/**
 * Tells the browser which places a page may load from or talk to. When a new outside service is added
 * (a player, a payment form, a sign-in button), add its address here or the browser blocks it.
 * Scripts stay "unsafe-inline" because Next.js puts small scripts inside pages that are built ahead of time.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${usesOneSignal ? " https://cdn.onesignal.com" : ""}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: https:",
  // Supabase for data and live updates; Cloudflare R2 for uploads sent straight from the browser.
  `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")} https://*.r2.cloudflarestorage.com${sentryHost}${usesOneSignal ? " https://onesignal.com https://*.onesignal.com" : ""}${isDev ? " ws:" : ""}`,
  "frame-src https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Stops Next.js adding upgrade instructions for AI assistants to AGENTS.md.
  experimental: { agentUpgrade: false },
  transpilePackages: ["@semms/api", "@semms/core", "@semms/tokens"],
  async rewrites() {
    // Keep links in delivered emails and cached app versions working.
    return ["email", "brand", "icons", "sounds"].map(folder => ({
      source: "/" + folder + "/scholau-:file",
      destination: "/" + folder + "/semms-:file",
    }));
  },
  async redirects() {
    return [
      { source: "/admin/materials", destination: "/admin/import", permanent: false },
      { source: "/admin/content-sync", destination: "/admin/import?method=bundle", permanent: false },
      { source: "/admin/reteach", destination: "/admin/import?method=again", permanent: false },
      { source: "/:path*", has: [{ type: "host", value: "scholau.vercel.app" }], destination: "https://scholau.com/:path*", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/avatars/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }, { source: "/icons/:path*", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }] }, { source: "/illustrations/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }] }, { source: "/brand/splash-logo.svg", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }] }, { source: "/:path*", headers: securityHeaders }, { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }, { source: "/push-sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] }];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Without the token the build still works; error reports then show shortened code names.
  sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN), injectDebugIds: Boolean(process.env.SENTRY_AUTH_TOKEN), delete: true },
  // A failed upload never stops a build, so let hosting builds say when it happens.
  silent: !process.env.CI,
  telemetry: false,
  bundleSizeOptimizations: { excludeTracing: true, excludeDebugStatements: true },
});
