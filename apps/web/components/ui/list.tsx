import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IntentLink } from "./intent-link";

export type Tone = "amber" | "teal" | "green" | "blue" | "pink" | "grey" | "red";

/** Round tinted icon that says what kind of thing a row is. Same kind, same colour, everywhere. */
export function IconLead({ icon: Icon, tone = "grey", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return <span className={cn("icon-lead", className)} data-tone={tone} aria-hidden><Icon size={21} strokeWidth={1.9} /></span>;
}

const courseTones: Tone[] = ["blue", "green", "amber", "teal"];

/** Only for the timetable, where classes sit side by side and need telling apart. */
export function courseTone(code: string): Tone {
  let sum = 0;
  for (const character of code) sum = (sum * 31 + character.charCodeAt(0)) % 9973;
  return courseTones[sum % courseTones.length] ?? "blue";
}

/** Course code square, in the Senns blue for every course. */
export function CourseTile({ code, className }: { code: string; className?: string }) {
  const parts = code.trim().split(/[\s-]+/);
  const number = parts.length > 1 ? parts[parts.length - 1] : "";
  const letters = parts.length > 1 ? parts[parts.length - 2] : parts[0]?.slice(0, 6);
  return <span className={cn("course-tile", className)} data-tone="blue" aria-hidden><span>{letters}</span>{number ? <span>{number}</span> : null}</span>;
}

/** Page body made of full-width white groups. On wider screens the groups become boxes. */
export function Screen({ children, className, narrow }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn("screen", narrow && "screen-narrow", className)}>{children}</div>;
}

export function Group({
  title,
  action,
  note,
  children,
  className,
  padded,
  id,
  as: Heading = "h2",
}: {
  title?: ReactNode;
  action?: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Adds the page edge around content that is not made of rows. */
  padded?: boolean;
  id?: string;
  as?: "h2" | "h3";
}) {
  return (
    <section id={id} className={cn("group-box", className)}>
      {title ? <div className="group-head"><Heading>{title}</Heading>{action}</div> : null}
      {note ? <p className="group-note">{note}</p> : null}
      {padded ? <div className={cn("group-body", !title && "group-body-top")}>{children}</div> : children}
    </section>
  );
}

/**
 * One line in a list: a lead (icon, course square or photo), a title, a quiet second line and something at the end.
 * With `href` or `onClick` the whole row is pressable. Put buttons in `trail` only on rows without either.
 */
export function Row({
  href,
  onClick,
  lead,
  title,
  sub,
  trail,
  highlight,
  className,
  disabled,
  label,
}: {
  href?: string;
  onClick?: () => void;
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  trail?: ReactNode;
  highlight?: boolean;
  className?: string;
  disabled?: boolean;
  label?: string;
}) {
  const pressable = Boolean(href || onClick);
  const body = <>
    {lead}
    <span className="row-copy"><span className="row-title">{title}</span>{sub ? <span className="row-sub">{sub}</span> : null}</span>
    {trail === undefined && pressable ? <ChevronRight className="row-chevron" size={18} aria-hidden /> : trail}
  </>;
  const classes = cn("row", highlight && "row-on", className);
  if (href) return <IntentLink href={href} className={classes} aria-label={label}>{body}</IntentLink>;
  if (onClick) return <button type="button" onClick={onClick} disabled={disabled} className={classes} aria-label={label}>{body}</button>;
  return <div className={classes}>{body}</div>;
}

/** Quiet value at the end of a row, such as a time or a count. */
export function RowValue({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <span className={cn("row-value", strong && "row-value-strong")}>{children}</span>;
}

export function MiniProgress({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <span className="mini-progress" role="img" aria-label={`${label}: ${percent}%`}><span style={{ width: `${percent}%` }} /></span>;
}

/** Short pages sit in the middle of the screen instead of leaving a gap below. */
export function CenterStage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("center-stage", className)}>{children}</div>;
}

/** Buttons that stay in reach at the bottom of the screen. */
export function FooterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("footer-bar", className)}>{children}</div>;
}

/** Small label for the state of something: open, scheduled, draft. */
export function StatusPill({ children, tone = "grey" }: { children: ReactNode; tone?: Tone }) {
  return <span className="status-pill" data-tone={tone}>{children}</span>;
}
