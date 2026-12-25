import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FullPage } from "@/components/ui/full-page";

export default function NotFound() {
  return <FullPage title="We couldn't find that page" actions={<Button asChild block><Link href="/home">Go to Home</Link></Button>}>
    <p>The link may be broken, or the page may have moved.</p>
  </FullPage>;
}
