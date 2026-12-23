import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@semms/api", "@semms/core", "@semms/tokens"],
  async rewrites() {
    // Keep links in delivered emails and cached app versions working.
    return ["email", "brand", "icons", "sounds"].map(folder => ({
      source: "/" + folder + "/scholau-:file",
      destination: "/" + folder + "/semms-:file",
    }));
  },
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "scholau.vercel.app" }], destination: "https://scholau.com/:path*", permanent: true }];
  },
  async headers() {
    return [{ source: "/avatars/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] }, { source: "/icons/:path*", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }] }, { source: "/illustrations/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }] }, { source: "/brand/splash-logo.svg", headers: [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }] }, { source: "/:path*", headers: securityHeaders }, { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }, { source: "/push-sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] }];
  },
};

export default nextConfig;
