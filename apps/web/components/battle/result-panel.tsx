"use client";

import { MathText } from "@/components/math/math-text";
import { PracticeCorrection } from "@/components/attempt/practice-correction";

import { CheckCircle2, MinusCircle, Trophy, XCircle, Zap } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Battle, BattleRound } from "@semms/api";
import { useProfile, useSemmsApi } from "@semms/api/react";
import { formatXp, formatXpDelta } from "@semms/core";
import { ReportDialog } from "@/components/report-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { CenterStage, CourseTile, FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { BattleOpponentFriend } from "./opponent-friend";
import { cancelReasonCopy, playerName } from "./outcome";
import { BattleResultCelebration } from "./result-celebration";

const HEADLINE = {
  win: { text: "You won!" },
  loss: { text: "You lost" },
  draw: { text: "It’s a draw" },
} as const;

/** Finished / voided results; corrections reveal only the viewer's own answer. */
export function ResultPanel({ battle, celebrate = false }: { battle: Battle; celebrate?: boolean }) {
  const profile = useProfile();
  const me = battle.participants.find((p) => p.is_me);
  const opponent = battle.participants.find((p) => !p.is_me);
  const voided = battle.state === "voided";
  const result = battle.outcome && battle.outcome.result !== "cancelled" ? battle.outcome.result : null;
  const headline = voided ? { text: "Result voided" } : result ? HEADLINE[result] : null;

  const [missedOnly, setMissedOnly] = useState(false);
  const missedCount = battle.rounds?.filter(round => !round.my_is_correct).length ?? 0;
  const visibleRounds = missedOnly ? battle.rounds?.filter(round => !round.my_is_correct) : battle.rounds;
  const courseLine = battle.courses?.length ? battle.courses.map((c) => c.code).join(", ") : battle.course ? `${battle.course.code} ${battle.course.title}` : null;
  const title = voided ? "Result voided" : result === "loss" && opponent ? `${playerName(opponent)} won this one` : headline?.text ?? "Battle complete";
  return (
    <Screen narrow className="focus-screen">
      {celebrate && !voided && (result === "win" || result === "loss") ? <BattleResultCelebration key={battle.battle_id} result={result} /> : null}
      <CenterStage className="battle-result">
        <span className="stage-icon" data-tone={result === "win" ? "amber" : "grey"}>{result === "win" ? <Trophy size={42} strokeWidth={1.8} aria-hidden /> : <Zap size={42} strokeWidth={1.8} aria-hidden />}</span>
        <h2>{title}</h2>
        <p className="battle-score" role="group" aria-label={`Final score: you ${me?.correct_count ?? 0}, opponent ${opponent?.correct_count ?? 0}`}><strong>{me?.correct_count ?? "–"}</strong><span>to</span><strong>{opponent?.correct_count ?? "–"}</strong></p>
        <div className="battle-pair">
          <span><Avatar name={me?.display_name ?? "You"} path={me?.avatar_path} size={56} />You</span>
          <span><Avatar name={playerName(opponent, "Opponent")} path={opponent?.avatar_path} size={56} />{playerName(opponent, "Opponent")}</span>
        </div>
        {courseLine ? <p>{courseLine}</p> : null}
        {!voided && battle.result_kind === "forfeit" ? <p>{me?.forfeited ? "You forfeited. Your opponent wins." : "Your opponent forfeited. You win."}</p> : null}
        {voided ? (
          <Alert tone="warning" title="Voided by an administrator">
            This result was voided by an administrator; XP was reversed.
          </Alert>
        ) : null}
        <dl className="stat-strip stat-box">
          <div><dt>XP</dt><dd>{formatXpDelta(battle.outcome?.xp_awarded ?? 0).replace(/ ?XP$/i, "")}</dd></div>
          <div><dt>correct</dt><dd>{me?.correct_count ?? 0} of {battle.round_count}</dd></div>
          <div><dt>your XP</dt><dd>{profile.data ? formatXp(profile.data.xp_total).replace(/ ?XP$/i, "") : "…"}</dd></div>
        </dl>
        {battle.outcome?.xp_awarded === 0 ? <p className="text-sm">{battle.result_kind === "forfeit" ? "No XP is awarded for forfeited battles." : "No XP this time. Your first 10 finished battles a day count, and the first 2 with the same person."}</p> : null}
      </CenterStage>

      {opponent?.user_id ? <BattleOpponentFriend opponent={opponent} /> : null}
      {battle.courses && battle.courses.length > 1 && battle.rounds ? (
        <Group title="By course">
          {battle.courses.map((course) => {
            const rounds = battle.rounds!.filter((r) => r.course_code === course.code);
            return <Row key={course.id} lead={<CourseTile code={course.code} />} title={course.title} sub={`Opponent ${rounds.filter((r) => r.opponent_is_correct).length} of ${rounds.length}`} trail={<RowValue strong>{rounds.filter((r) => r.my_is_correct).length} of {rounds.length}</RowValue>} />;
          })}
        </Group>
      ) : null}
      {battle.rounds && battle.rounds.length > 0 ? (
        <section className="group-box" aria-labelledby="rounds-heading">
          <div className="group-head">
            <h2 id="rounds-heading">{missedOnly ? "Missed questions" : "Questions"}</h2>
            {missedCount > 0 ? <button type="button" aria-pressed={missedOnly} onClick={() => setMissedOnly(value => !value)}>{missedOnly ? "Show all" : `Missed only (${missedCount})`}</button> : null}
          </div>
          <ol>{visibleRounds?.map((r) => <RoundRow key={r.position} round={r} battleId={battle.battle_id} />)}</ol>
        </section>
      ) : null}
      <div className="flex justify-center"><ReportDialog targetType="battle" targetId={battle.battle_id} triggerLabel="Report battle" title="Report this battle" /></div>
      <FooterBar>
        <Button asChild variant="outline"><Link href={`/battles?offering=${encodeURIComponent(battle.offering_id)}`}>Play again</Link></Button>
        <Button asChild><Link href="/battles">Done</Link></Button>
      </FooterBar>
    </Screen>
  );
}

export function RoundRow({ round, battleId }: { round: BattleRound; battleId: string }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const api = useSemmsApi();
  const correction = useQuery({
    queryKey: ["semms", "battle", "correction", battleId, round.position],
    queryFn: () => api.getBattleCorrection({ battleId, position: round.position }),
    enabled: expanded,
    staleTime: Infinity,
    retry: 1,
  });
  const letterOf = (optionId: string | null | undefined) => {
    const index = correction.data?.options?.findIndex(option => option.id === optionId) ?? -1;
    return index < 0 ? "" : `${String.fromCharCode(65 + index)}. `;
  };
  const mine = round.my_is_correct ? "correct" : round.my_option_id !== null || round.my_text_answer ? "incorrect" : "none";
  return (
    <li className="result-question">
      <div className="result-question-head">
        <h3>Question {round.position}{round.course_code ? `, ${round.course_code}` : ""}</h3>
        <Mark kind={mine} />
      </div>
      <p className="font-semibold"><MathText text={round.prompt} /></p>
      <div className="flex items-center justify-between gap-3 text-sm text-ink-muted">
        <span>Opponent: {round.opponent_is_correct ? "correct" : "wrong"}</span>
        <button type="button" className="text-action" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(value => !value)}>{expanded ? "Hide answer" : "View answer"}</button>
      </div>
      {expanded ? <div id={id} className="flex flex-col gap-3">
        {correction.isPending ? <p role="status" className="text-ink-muted">Loading answer…</p> : correction.isError ? <div><p role="alert" className="text-ink-muted">Couldn’t load this answer.</p><button type="button" className="text-action" onClick={() => void correction.refetch()}>Try again</button></div> : <>
          <dl>
            {mine !== "correct" ? <div className="answer" data-state={mine === "none" ? undefined : "wrong"}><dt className="sr-only">Your answer</dt><dd className="answer-text">{letterOf(round.my_option_id)}<MathText text={correction.data.my_answer ?? "You did not answer"} /></dd></div> : null}
            <div className="answer" data-state="right"><dt className="sr-only">Correct answer</dt><dd className="answer-text">{letterOf(correction.data.correct_option_id)}<MathText text={correction.data.correct_answer ?? "Answer unavailable"} /></dd></div>
          </dl>
          <div className="why-box"><PracticeCorrection correction={correction.data} options={correction.data.options} correctOptionId={correction.data.correct_option_id} selectedOptionId={round.my_option_id} report={{ targetType: "battle", targetId: battleId, reference: `battle question ${round.position}` }} /></div>
        </>}
      </div> : null}
    </li>
  );
}

function Mark({ kind }: { kind: "correct" | "incorrect" | "none" }) {
  if (kind === "correct") {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-success">
        <CheckCircle2 className="size-4" aria-hidden /> Correct
      </span>
    );
  }
  if (kind === "incorrect") {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-danger">
        <XCircle className="size-4" aria-hidden /> Wrong
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-ink-muted">
      <MinusCircle className="size-4" aria-hidden /> No answer
    </span>
  );
}

export function CancelledPanel({ battle }: { battle: Battle }) {
  return <>
    <CenterStage>
      <span className="stage-icon" data-tone="grey"><Zap size={42} strokeWidth={1.8} aria-hidden /></span>
      <h2>Battle cancelled</h2>
      <p>{cancelReasonCopy(battle.cancel_reason)} No XP was awarded.</p>
    </CenterStage>
    <FooterBar>
      <Button asChild variant="outline"><Link href="/battles">Back to Play</Link></Button>
      <Button asChild><Link href={`/battles?offering=${encodeURIComponent(battle.offering_id)}`}>Try again</Link></Button>
    </FooterBar>
  </>;
}
