"use client";

import { BookOpen, RefreshCw, WifiOff } from "lucide-react";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { useEffect, useState } from "react";
import { isApiError } from "@semms/api";
import { errorMessage } from "@semms/core";
import { SennsMotion } from "@/components/senns-motion";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { useOnline } from "@/lib/hooks";
import { ScreenSkeleton, type LoadingVariant } from "./screen-skeleton";

/** Whole screens wait with the waving S. Lists, tables and panels keep outlines of what is coming. */
const SCREEN_VARIANTS = new Set<LoadingVariant>(["home", "courses", "course", "lesson", "assessment"]);

export function LoadingState({ label = "Loading…", className, lines = 3, variant = "list" }: { label?: string; className?: string; lines?: number; variant?: LoadingVariant }) {
  const online = useOnline();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 12_000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className={cn("min-w-0 space-y-5", className)} data-loading-offline={!online} data-loading-variant={variant}>
      <div role="status" aria-live="polite" className={online && !slow ? "sr-only" : undefined}>
        {!online ? <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-card p-4 text-sm text-ink-muted"><WifiOff className="mt-0.5 size-5 shrink-0" aria-hidden /><p>You’re offline. This screen will load when your connection returns. Previously loaded screens may still be available.</p></div> : slow ? <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-card p-4 text-sm text-ink-muted"><p>This is taking longer than usual. Check your connection or try again.</p><Button variant="outline" size="sm" onClick={() => window.location.reload()}>Try again</Button></div> : <span className="sr-only">{label}</span>}
      </div>
      {SCREEN_VARIANTS.has(variant) ? (
        <div aria-hidden="true" className="senns-loading grid min-h-[60dvh] place-content-center gap-6 text-center">
          <SennsMotion name="loading" />
          <p className="text-base font-medium text-ink-muted">{label.replace(/…$/, "")}</p>
        </div>
      ) : <div aria-hidden="true"><ScreenSkeleton variant={variant} lines={lines} /></div>}
    </div>
  );
}

export function SkeletonState({ label = "Loading…" }: { label?: string }) {
  return <LoadingState label={label} lines={2} />;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  // Admin tables stay plain. Everywhere else the S keeps an empty screen company.
  const plain = usePathname()?.startsWith("/admin");
  return (
    <div className={cn("empty-state", className)}>
      {icon ? <span className="text-brand-primary" aria-hidden>{icon}</span> : plain ? null : <SennsMotion name="look" className="size-28" />}
      <h2>{title}</h2>
      {description ? <div className="max-w-md text-ink-muted">{description}</div> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

/** Friendly retry card. Support correlation stays in logs — never shown in UI. */
export function ErrorState({
  error,
  onRetry,
  title = "We couldn't load this",
  className,
  action,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  className?: string;
  action?: React.ReactNode;
}) {
  const apiErr = isApiError(error) ? error : null;
  const offline = apiErr?.code === "NETWORK";
  const notEnrolled = apiErr?.code === "NOT_ENROLLED";
  const forbidden = apiErr?.code === "FORBIDDEN";
  const unavailable = apiErr?.code === "CONTENT_UNAVAILABLE" || apiErr?.code === "NOT_FOUND";
  const message = apiErr ? errorMessage(apiErr) : "Something went wrong. Please try again.";

  useEffect(() => {
    if (apiErr?.reference) console.warn("[semms]", apiErr.code, apiErr.reference);
  }, [apiErr]);

  const heading = offline
    ? "You're offline"
    : notEnrolled
      ? "You're not enrolled"
      : unavailable
        ? "This isn't available"
        : forbidden
          ? "You can't open this"
          : title;

  const Icon = offline ? WifiOff : notEnrolled ? BookOpen : RefreshCw;
  const showRetry = Boolean(onRetry) && !notEnrolled && !forbidden && !unavailable;

  return (
    <div role="alert" className={cn("empty-state", className)}>
      <span
        className={cn(
          "inline-flex size-14 items-center justify-center rounded-full",
          offline ? "bg-surface-tint text-ink-muted" : notEnrolled ? "bg-surface-tint text-brand-primary" : "bg-danger-bg text-danger",
        )}
        aria-hidden
      >
        <Icon className="size-7" />
      </span>
      <div className="space-y-1.5">
        <h2>{heading}</h2>
        <p className="mx-auto max-w-md text-ink-muted">{message}</p>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {showRetry ? (
          <Button onClick={onRetry} variant="primary">
            <RefreshCw className="size-4" aria-hidden /> Try again
          </Button>
        ) : null}
        {action}
      </div>
    </div>
  );
}

/** Inline error for mutations: message, field errors are handled by forms. */
export function InlineError({ error, className }: { error: unknown; className?: string }) {
  const apiErr = isApiError(error) ? error : null;
  useEffect(() => {
    if (apiErr?.reference) console.warn("[semms]", apiErr.code, apiErr.reference);
  }, [apiErr]);
  if (!error) return null;
  return (
    <p role="alert" className={cn("rounded-control border border-line-red bg-danger-bg p-3 text-sm font-medium text-danger", className)}>
      {apiErr ? errorMessage(apiErr) : "Something went wrong. Please try again."}
    </p>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) { return <LoadingState label={label} variant="question" />; }
