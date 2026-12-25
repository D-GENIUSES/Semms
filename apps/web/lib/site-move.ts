/**
 * The app moved from scholau.com to senns.app. Once NEXT_PUBLIC_SITE_URL names the new address, the old one
 * only shows the /moved page, which saves what is left on the device and then opens the same page on senns.app.
 */
export const NEW_ORIGIN = "https://senns.app";
export const OLD_HOSTS = ["scholau.com", "www.scholau.com"];
/** Set when someone chooses to save something on the old address first: notes by signing in, or exam scans by exporting. */
export const SAVE_FIRST = "senns-save-first";

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview/i;
/** Emailed links and Google sign-in come back here, and need the cookies of the address they started from. */
const KEEP = ["/auth", "/reset-password", "/offline", "/api", "/moved", "/__scholau", "/monitoring"];
const SAVING = ["/sign-in", "/verify", "/recover", "/lecturer/scan"];
const inside = (path: string, sections: string[]) => sections.some((section) => path === section || path.startsWith(`${section}/`));

export const siteMoved = () => process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") === NEW_ORIGIN;

/** What the old address does with a request: carry on, show the /moved page, or send it straight on. */
export function oldAddressAction(request: { host: string | null; method: string; path: string; agent: string | null; saveFirst: boolean }): "serve" | "moved" | "forward" {
  if (!siteMoved() || !OLD_HOSTS.includes(request.host?.toLowerCase().split(":")[0] ?? "")) return "serve";
  if (!["GET", "HEAD"].includes(request.method) || inside(request.path, KEEP)) return "serve";
  // Search engines and link previews keep nothing on a device.
  if (BOTS.test(request.agent ?? "") || ["/sitemap.xml", "/robots.txt"].includes(request.path)) return "forward";
  if (request.saveFirst && inside(request.path, SAVING)) return "serve";
  return "moved";
}
