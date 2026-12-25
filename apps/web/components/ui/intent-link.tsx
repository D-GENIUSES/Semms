"use client";

import Link, { useLinkStatus } from "next/link";
import { type ComponentProps, useState } from "react";

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="link-pending" aria-hidden /> : null;
}

/**
 * A link for lists. Next.js normally asks the server about every link it can see, so a page with 13 rows made
 * about 26 extra requests before anything was tapped. This one asks only when a finger or mouse reaches it.
 */
export function IntentLink({ children, ...props }: ComponentProps<typeof Link>) {
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  return <Link {...props} prefetch={wanted ? null : false} onMouseEnter={want} onTouchStart={want} onFocus={want}>{children}<Pending /></Link>;
}
