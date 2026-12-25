"use client";
import { InlineSkeleton } from "@/components/ui/misc";

import { Clock, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type Battle, type BattleCurrentQuestion, isApiError } from "@semms/api";
import { normalizeGapAnswer } from "@semms/core";
import { useSubmitBattleAnswer } from "@semms/api/react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FooterBar } from "@/components/ui/list";
import { LiveRegion } from "@/components/ui/misc";
import { InlineError } from "@/components/ui/states";
import { useServerCountdown } from "@/lib/hooks";
import { BattleAnswerOptions } from "./answer-options";
import { BattleGapAnswer } from "./gap-answer";
import { totalWindowMs } from "./countdown";
import { useRefetchWhenDue } from "./hooks";

type AnswerStatus = "idle" | "selected" | "sending" | "received" | "unsent" | "time_up" | "error";

/** One battle round. Mounted per position (keyed), so local selection resets between questions. */
export function QuestionPanel({
  battle,
  question,
  refetch,
}: {
  battle: Battle;
  question: BattleCurrentQuestion;
  refetch: () => unknown;
}) {
  const submit = useSubmitBattleAnswer();
  const remaining = useRefetchWhenDue(question.deadline, refetch);
  const readingRemaining = useServerCountdown(question.opened_at);
  const reading = readingRemaining > 0;
  const [selected, setSelected] = useState<string | null>(question.my_option_id);
  const [gapText, setGapText] = useState(question.my_text_answer ?? "");
  const isGap = question.answer_format === "fill_in_gap";
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const ack = submit.data && submit.data.position === question.position ? submit.data : null;
  const lockedOption = ack?.option_id ?? question.my_option_id;
  const lockedGap = ack?.text_answer ?? question.my_text_answer;
  const shown = lockedOption ?? selected;

  let status: AnswerStatus = "idle";
  if (lockedOption || (isGap && lockedGap)) status = "received";
  else if (submit.isPending) status = "sending";
  else if (isApiError(submit.error, "NETWORK")) status = "unsent";
  else if (isApiError(submit.error, "DEADLINE_PASSED")) status = "time_up";
  else if (submit.error) status = "error";
  else if (selected || (isGap && gapText.trim())) status = "selected";

  const optionsLocked = reading || remaining <= 0 || status === "received" || status === "sending" || status === "unsent" || status === "time_up";
  const canSubmitGap = isGap && gapText.trim().length > 0;
  const keptEarlier = Boolean(ack?.already_answered && selected && ack.option_id !== selected);

  const send = () => {
    if (isGap) {
      if (!canSubmitGap) return;
      submit.mutate({ battleId: battle.battle_id, position: question.position, textAnswer: normalizeGapAnswer(gapText) });
      return;
    }
    if (!selected) return;
    submit.mutate({ battleId: battle.battle_id, position: question.position, optionId: selected });
  };

  const clock = reading ? readingRemaining : remaining;
  const total = reading ? totalWindowMs(question.reading_at, question.opened_at, 3000) : totalWindowMs(question.opened_at, question.deadline, 5000);
  const seconds = Math.max(0, Math.ceil(clock / 1000));
  const low = !reading && clock <= 2000;

  return <>
    <div className="battle-clock" data-low={low || undefined} role="timer" aria-label={`${seconds} seconds ${reading ? "until answering opens" : "left to answer"}`}>
      <span className="battle-clock-track"><span style={{ width: `${total > 0 ? Math.max(0, Math.min(100, (clock / total) * 100)) : 0}%` }} /></span>
    </div>
    <div className="stage">
      <div className="stage-middle">
        <div className="stage-count">
          <h2 ref={headingRef} tabIndex={-1} className="question-count">Question {question.position} of {battle.round_count}{question.course_code ? `, ${question.course_code}` : ""}</h2>
          <strong className="battle-seconds" data-low={low || undefined} aria-hidden>{reading ? `Read, ${seconds}` : seconds}</strong>
        </div>
        {isGap ? (
          <BattleGapAnswer question={question} value={gapText} disabled={optionsLocked} onChange={setGapText} />
        ) : (
          <BattleAnswerOptions question={question} selected={shown} disabled={optionsLocked} received={status === "received"} onSelect={setSelected} />
        )}

        <StatusLine status={status} revealed={battle.latest_round_result?.position === question.position} />
        {keptEarlier ? <p className="text-ink-muted">Your first answer for this question was kept.</p> : null}
        {status === "error" ? <InlineError error={submit.error} /> : null}
        <LiveRegion>{STATUS_ANNOUNCEMENT[status]}</LiveRegion>
      </div>
    </div>
    {status === "received" || status === "time_up" ? null : (
      <FooterBar>
        {status === "unsent" ? (
          <Button onClick={submit.retryLast}>Retry sending answer</Button>
        ) : (
          <Button onClick={send} disabled={reading || remaining <= 0 || (isGap ? !canSubmitGap : !selected)} loading={status === "sending"}>
            {reading ? "Read the question first" : selected || (isGap && canSubmitGap) ? "Lock in answer" : "Pick an answer"}
          </Button>
        )}
      </FooterBar>
    )}
  </>;
}

const STATUS_ANNOUNCEMENT: Record<AnswerStatus, string> = {
  idle: "",
  selected: "",
  sending: "Sending answer…",
  received: "Answer locked in",
  unsent: "Answer not sent yet",
  time_up: "Time's up for this question",
  error: "",
};

function StatusLine({ status, revealed }: { status: AnswerStatus; revealed: boolean }) {
  switch (status) {
    case "selected":
      return null;
    case "sending":
      return (
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted">
          <InlineSkeleton /> Sending…
        </p>
      );
    case "received":
      return (
        <p className="text-ink-muted">{revealed ? "Locked in. The next question is coming." : "Locked in. Waiting for your opponent."}</p>
      );
    case "unsent":
      return (
        <Alert tone="warning" title="Answer not sent yet">
          <span className="inline-flex items-center gap-1">
            <WifiOff className="size-4" aria-hidden /> We couldn&apos;t reach Senns. Your choice is saved. Try again before the timer ends.
          </span>
        </Alert>
      );
    case "time_up":
      return (
        <Alert tone="warning" title="Time's up for this question">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-4" aria-hidden /> This answer arrived after the deadline and won&apos;t count.
          </span>
        </Alert>
      );
    default:
      return null;
  }
}
