"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { FullPage } from "@/components/ui/full-page";
import { reportError } from "@/lib/report-error";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[semms]", error.digest ?? "client-error", error);
    reportError(error);
  }, [error]);

  return <FullPage role="alert" title="Something went wrong" actions={<><Button block onClick={reset}>Try again</Button><Button asChild block variant="outline"><Link href="/home">Go to Home</Link></Button></>}>
    <p>This page hit an unexpected problem. Your saved progress is not affected.</p>
  </FullPage>;
}
