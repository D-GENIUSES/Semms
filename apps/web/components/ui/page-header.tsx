"use client";

import type { ReactNode } from "react";
import { useScreenBar } from "@/components/shell/screen-bar";

/** Page title. Where the shared header is on screen, the title moves up into it. */
export function PageHeader({ title, description, actions, eyebrow }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  const named = typeof title === "string";
  const inBar = useScreenBar(named ? title : undefined) && named;
  if (inBar && !description && !actions && !eyebrow) return null;
  return (
    <div className="page-header mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? <div className="text-sm font-semibold text-ink-muted">{eyebrow}</div> : null}
        {inBar ? null : <h1 className="text-2xl font-bold">{title}</h1>}
        {description ? <p className="text-base text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
