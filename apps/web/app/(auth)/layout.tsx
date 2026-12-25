import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { LegalLinks } from "@/components/legal-links";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <Link href="/home" aria-label="Senns home" className="auth-logo"><Logo /></Link>
      <main id="main" tabIndex={-1} className="auth-card">{children}</main>
      <footer><LegalLinks /><Link href="/home">Continue as guest</Link></footer>
    </div>
  );
}
