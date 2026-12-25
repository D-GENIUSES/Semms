"use client";

import Link from "next/link";
import { UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import type { QueueEntry } from "@semms/api";
import { useProfile } from "@semms/api/react";
import { COPY, formatCountdown } from "@semms/core";
import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar } from "@/components/ui/list";
import { useServerCountdown, useServerElapsed } from "@/lib/hooks";
import { Versus } from "./versus";

/** Waiting room for one queue entry; switches to the "no opponent" state when the server window ends. */
export function QueueWaiting({
  queue,
  courseLabel,
  onCancel,
  cancelling,
  noOpponent,
}: {
  queue: QueueEntry;
  courseLabel: string | null;
  onCancel: () => void;
  cancelling: boolean;
  noOpponent: ReactNode;
}) {
  const remaining = useServerCountdown(queue.expires_at);
  const profile = useProfile();
  const elapsed = useServerElapsed(queue.queued_at);
  if (remaining <= 0) return <>{noOpponent}</>;
  return <>
    <CenterStage>
      <Versus left={{ name: "You", path: profile.data?.avatar_path }} />
      <h2>Looking for an opponent</h2>
      <p>{courseLabel ? `${courseLabel}. ` : null}We match you with a classmate in the same course.</p>
      <dl className="stat-strip stat-box">
        <div><dt>questions</dt><dd>5</dd></div>
        <div><dt>searching for</dt><dd>{formatCountdown(elapsed)}</dd></div>
        <div><dt>time left</dt><dd>{formatCountdown(remaining)}</dd></div>
      </dl>
    </CenterStage>
    <FooterBar><Button variant="outline" onClick={onCancel} loading={cancelling}>Cancel search</Button></FooterBar>
  </>;
}

export function NoOpponent({ onRetry, retrying, canRetry, children }: { onRetry: () => void; retrying: boolean; canRetry: boolean; children?: ReactNode }) {
  return <>
    <CenterStage>
      <span className="stage-icon" data-tone="grey"><UsersRound size={40} strokeWidth={1.8} aria-hidden /></span>
      <h2>{COPY.battle.noOpponent}</h2>
      <p>Nobody else was searching in this course. You can try again or keep studying.</p>
      {children}
    </CenterStage>
    <FooterBar>
      <Button asChild variant="outline"><Link href="/study">Keep studying</Link></Button>
      {canRetry ? <Button onClick={onRetry} loading={retrying}>Try again</Button> : <Button asChild><Link href="/battles">Pick a course</Link></Button>}
    </FooterBar>
  </>;
}
