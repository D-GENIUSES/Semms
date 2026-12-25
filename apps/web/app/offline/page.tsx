import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FullPage } from "@/components/ui/full-page";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return <FullPage title="You are offline" actions={<Button asChild block><Link href="/home">Try again</Link></Button>}>
    <p>Pages you opened before may still be here. Battles and everything else come back when you reconnect.</p>
  </FullPage>;
}
