import * as React from "react";
import { cn } from "@/lib/utils";

const badgeTones = {
  neutral: "bg-tone-grey text-tone-grey-ink",
  brand: "bg-surface-tint text-brand-primary",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
} as const;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof badgeTones }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeTones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Progress({
  value,
  label,
  className,
  tone = "brand",
}: {
  value: number;
  label: string;
  className?: string;
  tone?: "brand" | "success" | "warning";
}) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("h-1.5 min-w-0 w-full overflow-hidden rounded-pill bg-track", className)}
    >
      <div
        className={cn(
          "h-full rounded-pill transition-[width] duration-500",
          tone === "brand" && "bg-brand-primary",
          tone === "success" && "bg-success",
          tone === "warning" && "bg-warning",
        )}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("loading-shape rounded-control bg-line", className)} />;
}

export function InlineSkeleton({ className }: { className?: string }) {
 return <span aria-hidden className={cn("loading-shape inline-block h-2 w-8 shrink-0 rounded-full bg-line", className)} />;
}

export { PageHeader } from "./page-header";

export function Stat({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-line bg-surface-card p-3">
      {icon ? (
        <span className="inline-flex size-10 items-center justify-center rounded-pill bg-surface-tint text-brand-primary" aria-hidden>
          {icon}
        </span>
      ) : null}
      <div className="min-w-0">
        <div className="text-sm text-ink-muted">{label}</div>
        <div className="text-lg font-bold text-ink">{value}</div>
      </div>
    </div>
  );
}

/** Polite live region for save/answer feedback. */
export function LiveRegion({ children, assertive }: { children: React.ReactNode; assertive?: boolean }) {
  return (
    <div role={assertive ? "alert" : "status"} aria-live={assertive ? "assertive" : "polite"} className="sr-only">
      {children}
    </div>
  );
}
