"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/** Last resort when the page frame itself fails, so it cannot rely on the app's styles or components. */
export default function RootError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { reportError(error); }, [error]);
  return <html lang="en">
    <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, minHeight: "100dvh", display: "grid", placeContent: "center", textAlign: "center", padding: 24, colorScheme: "light dark" }}>
      <title>Something went wrong · Senns</title>
      <main role="alert">
        <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
        <p>Senns hit an unexpected problem. Your saved progress is not affected.</p>
        <button type="button" onClick={() => location.reload()} style={{ font: "inherit", padding: "12px 24px", minHeight: 44 }}>Try again</button>
      </main>
    </body>
  </html>;
}
