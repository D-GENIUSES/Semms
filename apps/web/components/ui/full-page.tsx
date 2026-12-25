import type { ReactNode } from "react";
import { SennsMotion } from "@/components/senns-motion";

/** One message in the middle of the whole screen: offline, not found, something broke. */
export function FullPage({ title, children, actions, role }: { title: string; children: ReactNode; actions: ReactNode; role?: "alert" }) {
  return <main id="main" tabIndex={-1} className="full-page">
    <SennsMotion name="look" className="size-32" />
    <div role={role}><h1>{title}</h1>{children}</div>
    <div className="full-page-actions">{actions}</div>
  </main>;
}
