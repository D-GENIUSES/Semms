import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** One account page: a bar with the way back, then the form. Short pages sit in the middle. */
export function AuthScreen({ title, back, onBack, children, top }: { title: string; back?: string; onBack?: () => void; children: ReactNode; top?: boolean }) {
  return <>
    <header className="auth-bar">
      {onBack ? <button type="button" className="screen-back" aria-label="Back" onClick={onBack}><ArrowLeft size={23} strokeWidth={1.9} aria-hidden /></button>
        : back ? <Link href={back} className="screen-back" aria-label="Back"><ArrowLeft size={23} strokeWidth={1.9} aria-hidden /></Link> : null}
      <h1>{title}</h1>
      <Link href="/privacy#contact" className="text-action">Help</Link>
    </header>
    <div className="auth-body" data-top={top || undefined}>{children}</div>
  </>;
}

export function AuthHeading({ title, description, icon: Icon }: { title: ReactNode; description?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="auth-heading">
      {Icon ? <span className="stage-icon"><Icon size={38} strokeWidth={1.8} aria-hidden /></span> : null}
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function AuthOr({ children = "or use your email" }: { children?: ReactNode }) {
  return <p className="auth-or">{children}</p>;
}
