import { COPY, formatCountdown } from "@semms/core";
import { LiveRegion } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

function milestone(remainingMs: number): string | null {
  if (remainingMs <= 0) return "Time is up.";
  if (remainingMs <= 60_000) return "Less than 1 minute left.";
  if (remainingMs <= 5 * 60_000) return "Less than 5 minutes left.";
  return null;
}

/** Display-only countdown derived from the server clock. The server decides which answers count. */
export function AttemptTimer({ remainingMs }: { remainingMs: number }) {
  const low = remainingMs <= 60_000;
  const warn = remainingMs <= 5 * 60_000;
  return (
    <span className={cn("stage-timer", (low || warn) && "is-low")} title={COPY.learning.timerRule}>
      <span className="sr-only">Time remaining: </span>
      {formatCountdown(remainingMs)}
      <LiveRegion>{milestone(remainingMs)}</LiveRegion>
    </span>
  );
}
