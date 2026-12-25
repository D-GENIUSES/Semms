"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import type { Battle } from "@semms/api";
import { COPY } from "@semms/core";
import { ReportDialog } from "@/components/report-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CenterStage } from "@/components/ui/list";
import { Spinner } from "@/components/ui/states";
import { useServerCountdown } from "@/lib/hooks";
import { useAfter, useRefetchWhenDue } from "./hooks";
import { QuestionPanel } from "./question-panel";

/**
 * countdown/active rendering. Phases are derived from server timestamps (starts_at, question
 * deadlines, ends_at) for display only; the server decides answer eligibility and the result.
 */
export function PlayPhase({ battle, refetch }: { battle: Battle; refetch: () => unknown }) {
  const toEnd = useServerCountdown(battle.ends_at);
  const toStart = useRefetchWhenDue(battle.state === "countdown" ? battle.starts_at : null, refetch);

  if (battle.ends_at && toEnd <= 0) return <FinalizingPanel battleId={battle.battle_id} refetch={refetch} />;
  if (battle.starts_at && toStart > 0) return <CountdownPanel remainingMs={toStart} />;
  if (battle.current_question) {
    return <QuestionPanel key={battle.current_question.position} battle={battle} question={battle.current_question} refetch={refetch} />;
  }
  if (battle.next_question_at) return <BetweenRounds key={battle.next_question_at} at={battle.next_question_at} refetch={refetch} />;
  return <SyncingPanel refetch={refetch} />;
}

function CountdownPanel({ remainingMs }: { remainingMs: number }) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  return (
    <CenterStage>
      <h2>Get ready</h2>
      <p>The first question appears in</p>
      <p className="stage-number" aria-hidden>{seconds}</p>
      <p className="sr-only" role="status" aria-live="polite">
        {seconds > 0 && seconds % 5 === 0 ? `${seconds} seconds until the first question` : ""}
      </p>
      <p>{COPY.battle.format}</p>
    </CenterStage>
  );
}

function BetweenRounds({ at, refetch }: { at: string; refetch: () => unknown }) {
  const remaining = useRefetchWhenDue(at, refetch);
  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  return (
    <CenterStage>
      <h2 role="status">{seconds > 0 ? `Next question in ${seconds}` : "Loading the next question…"}</h2>
    </CenterStage>
  );
}

function SyncingPanel({ refetch }: { refetch: () => unknown }) {
  useEffect(() => {
    void refetch();
    const id = window.setInterval(() => void refetch(), 1500);
    return () => window.clearInterval(id);
  }, [refetch]);
  return (
    <CenterStage><Spinner label="Syncing with the battle…" /></CenterStage>
  );
}

export function FinalizingPanel({ battleId, refetch }: { battleId: string; refetch: () => unknown }) {
  const slow = useAfter(30_000);
  useEffect(() => {
    void refetch();
  }, [refetch]);
  return (
    <CenterStage>
        <Spinner label={COPY.battle.finalizing} />
        {slow ? (
          <Alert
            tone="warning"
            role="status"
            className="w-full text-left"
            title="Your results are taking a little longer. Refresh or contact support."
            action={
              <>
                <Button size="sm" variant="secondary" onClick={() => void refetch()}>
                  <RefreshCw className="size-4" aria-hidden /> Refresh
                </Button>
                <ReportDialog targetType="battle" targetId={battleId} triggerLabel="Contact support" />
              </>
            }
          >
            Your answers are safe. Results usually appear within a few seconds.
          </Alert>
        ) : null}
    </CenterStage>
  );
}
