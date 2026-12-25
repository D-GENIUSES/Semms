"use client";

import type { BattleRoundResult, BattleRoundStatus } from "@semms/api";

const LABELS: Record<BattleRoundStatus, string> = { correct: "Correct", incorrect: "Wrong", unanswered: "No answer" };

/** Lives outside the question panel so the last result survives question transitions. */
export function BattleRoundResultStrip({ result }: { result?: BattleRoundResult | null }) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {result ? (
        <p className="round-strip">
          <span>Question {result.position}</span>
          <span data-status={result.my_status}>You: {LABELS[result.my_status]}</span>
          <span data-status={result.opponent_status}>Opponent: {LABELS[result.opponent_status]}</span>
        </p>
      ) : null}
    </div>
  );
}
