import type { Metadata } from "next";
import { SiteMoved } from "@/components/site-moved";
import { NEW_ORIGIN } from "@/lib/site-move";

export const metadata: Metadata = { title: "We moved to senns.app" };

/** Shown for every page on the old address. See lib/site-move.ts. */
export default function MovedPage() {
  return <>
    <SiteMoved />
    <noscript><p style={{ padding: 24, textAlign: "center" }}>Senns is now at <a href={NEW_ORIGIN}>senns.app</a>.</p></noscript>
  </>;
}
