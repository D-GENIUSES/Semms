import Link from "next/link";
import { COPY } from "@semms/core";
import { Button } from "./ui/button";
import { FullPage } from "./ui/full-page";

export function ServiceUnavailable({ reference, message }: { reference?: string; message?: string }) {
  if (reference) {
    // Keep for support logs; never render in the UI.
    console.warn("[semms] service unavailable", reference);
  }
  return <FullPage title="We can't reach Senns right now" actions={<><Button asChild block><a href="">Try again</a></Button><Button asChild block variant="outline"><Link href="/privacy">Contact and privacy</Link></Button></>}>
    <p>{message ?? COPY.empty.serviceUnavailable}</p>
  </FullPage>;
}
