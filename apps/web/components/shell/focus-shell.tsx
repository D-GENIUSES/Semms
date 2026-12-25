"use client";

import { X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { createSlot } from "./slot";

const bar = createSlot();

/**
 * Focused shell for battles and tests: no menu, so leaving goes through the page's own
 * close button, which explains what happens to the work.
 */
export function FocusShell({ children }: { children: ReactNode }) {
  return (
    <div className="focus-shell">
      <header className="app-header focus-header"><bar.Slot className="focus-bar" /></header>
      <main id="main" tabIndex={-1} className="focus-main">{children}</main>
    </div>
  );
}

/** Fills the header: close button, name, and a timer or buttons on the right. */
export function FocusBar({ title, onClose, closeHref, closeLabel = "Leave", children }: { title: ReactNode; onClose?: () => void; closeHref?: string; closeLabel?: string; children?: ReactNode }) {
  return <bar.Fill>
    {onClose ? <button type="button" className="screen-back" onClick={onClose} aria-label={closeLabel}><X size={24} strokeWidth={1.9} aria-hidden /></button>
      : closeHref ? <Link href={closeHref} className="screen-back" aria-label={closeLabel}><X size={24} strokeWidth={1.9} aria-hidden /></Link> : null}
    <h1 className="screen-title">{title}</h1>
    <div className="header-account">{children}</div>
  </bar.Fill>;
}

/** Thin line under the header showing how far along a test is. */
export function StageProgress({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="stage-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}><span style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} /></div>;
}
