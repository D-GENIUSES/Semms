"use client";

import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { type Attempt, type AttemptQuestion, isApiError, newRequestKey, type ReviewCheckResult } from "@semms/api";
import { useCheckReviewAnswer } from "@semms/api/react";
import { COPY, errorMessage, pluralize } from "@semms/core";
import { StageProgress } from "@/components/shell/focus-shell";
import { QuestionActions } from "@/components/question-actions";
import { Button } from "@/components/ui/button";
import { FooterBar } from "@/components/ui/list";
import { ConfirmDialog } from "@/components/ui/dialog";
import { LiveRegion } from "@/components/ui/misc";
import { EmptyState, InlineError } from "@/components/ui/states";
import { useBeforeUnload } from "@/lib/hooks";
import { AnswerFeedback } from "./answer-feedback";
import { AttemptHeader } from "./attempt-header";
import { AttemptTimer } from "./attempt-timer";
import { ExpiredNotice } from "./expired-notice";
import { QuestionLegend } from "./question-legend";
import { QuestionOptions } from "./question-options";
import { type RefetchAttempt, useAttemptLifecycle } from "./use-attempt-lifecycle";

function omit<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const next = { ...record };
  delete next[key];
  return next;
}

interface QuestionView {
  locked: boolean;
  selected: string | null;
  feedback: AttemptQuestion["feedback"];
}

/** Review: one question at a time with immediate, server-checked feedback. The first checked answer is locked. */
export function ReviewPlayer({ attempt, onRefetch }: { attempt: Attempt; onRefetch: RefetchAttempt }) {
  const attemptId = attempt.attempt_id;
  const questions = attempt.questions;
  const check = useCheckReviewAnswer();
  const { submit, remaining, expired, onFinalized, markDeadlinePassed } = useAttemptLifecycle(attempt, onRefetch);

  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, ReviewCheckResult>>({});
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, unknown>>({});
  const [checking, setChecking] = useState<string | null>(null);
  const [animatedQuestion, setAnimatedQuestion] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const viewOf = (q: AttemptQuestion): QuestionView => {
    const r = checked[q.question_version_id];
    if (r) return { locked: true, selected: r.option_id, feedback: r };
    if (q.saved?.locked) return { locked: true, selected: q.saved.option_id, feedback: q.feedback };
    return { locked: false, selected: choice[q.question_version_id] ?? null, feedback: null };
  };

  const uncheckedSelections = questions.filter((q) => !viewOf(q).locked && choice[q.question_version_id]).length;
  useBeforeUnload(!expired && uncheckedSelections > 0);

  if (questions.length === 0) {
    return <EmptyState title="This review has no questions" description={COPY.empty.contentRemoved} />;
  }

  const safeIndex = Math.min(index, questions.length - 1);
  const current = questions[safeIndex]!;
  const view = viewOf(current);
  const qv = current.question_version_id;
  const unchecked = questions.filter((q) => !viewOf(q).locked).length;

  const goTo = (i: number) => {
    setAnimatedQuestion(null);
    setIndex(i);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const choose = (optionId: string) => {
    setChoice((prev) => ({ ...prev, [qv]: optionId }));
    setKeys((prev) => omit(prev, qv));
    setErrors((prev) => omit(prev, qv));
  };

  const doCheck = () => {
    const optionId = choice[qv];
    if (!optionId) return;
    const requestKey = keys[qv] ?? newRequestKey();
    setKeys((prev) => ({ ...prev, [qv]: requestKey }));
    setErrors((prev) => omit(prev, qv));
    setChecking(qv);
    check
      .mutateAsync({ attemptId, questionVersionId: qv, optionId, requestKey })
      .then((res) => {
        setAnimatedQuestion(qv);
        setChecked((prev) => ({ ...prev, [qv]: res }));
        setAnnouncement(res.is_correct ? "Correct. Read the explanation below." : "Incorrect. Read the correct answer and explanation below.");
      })
      .catch((err: unknown) => {
        setErrors((prev) => ({ ...prev, [qv]: err }));
        setAnnouncement(isApiError(err) ? errorMessage(err) : "Something went wrong. Please try again.");
        if (isApiError(err, "DEADLINE_PASSED")) markDeadlinePassed();
      })
      .finally(() => setChecking(null));
  };

  const doSubmit = () => submit.mutate({ attemptId }, { onSuccess: onFinalized });
  const finish = () => (unchecked > 0 ? setConfirmOpen(true) : doSubmit());

  const last = safeIndex >= questions.length - 1;

  return (
    <>
      <AttemptHeader attempt={attempt}>
        {attempt.expires_at ? <AttemptTimer remainingMs={remaining} /> : null}
        <QuestionActions
          key={qv}
          source={{ kind: "bank", version: qv }}
          report={{ targetType: "question", targetId: qv }}
        />
      </AttemptHeader>
      <StageProgress value={questions.length - unchecked} max={questions.length} label="Questions checked" />

      <div className="stage">
        {expired ? <ExpiredNotice error={submit.error} onRetry={submit.retryLast} /> : null}
        <div className="stage-middle">
          <QuestionOptions
            name={`q-${qv}`}
            legend={<QuestionLegend ref={headingRef} position={safeIndex + 1} total={questions.length} prompt={current.prompt} />}
            options={current.options}
            value={view.selected}
            onChange={choose}
            disabled={view.locked || expired || checking === qv}
            reveal={view.feedback?.correct_option_id ? { correctOptionId: view.feedback.correct_option_id } : null}
          />
          {view.locked && !view.feedback ? <p className="text-ink-muted">Answer locked. Feedback will be shown in your results.</p> : null}
          <InlineError error={errors[qv]} />
        </div>
      </div>
      {view.feedback ? (
        <AnswerFeedback key={qv} correct={view.feedback.is_correct} explanation={view.feedback.explanation} steps={view.feedback.steps} correction={view.feedback} options={current.options} correctOptionId={view.feedback.correct_option_id} selectedOptionId={view.selected} report={{ targetType: "question", targetId: qv }} animate={animatedQuestion === qv} />
      ) : null}

      <FooterBar>
        {safeIndex > 0 ? <Button variant="outline" size="icon" className="footer-icon" aria-label="Previous question" onClick={() => goTo(safeIndex - 1)}><ArrowLeft aria-hidden /></Button> : null}
        {view.locked ? (
          last
            ? <Button onClick={finish} loading={submit.isPending && !confirmOpen} disabled={expired}>Finish</Button>
            : <Button onClick={() => goTo(safeIndex + 1)}>Next question</Button>
        ) : <>
          {last
            ? <Button variant="outline" onClick={finish} loading={submit.isPending && !confirmOpen} disabled={expired}>Finish</Button>
            : <Button variant="outline" onClick={() => goTo(safeIndex + 1)}>Skip</Button>}
          <Button onClick={doCheck} disabled={!choice[qv] || expired} loading={checking === qv}>{errors[qv] ? "Try again" : "Check answer"}</Button>
        </>}
      </FooterBar>
      {!confirmOpen && !expired ? <InlineError error={submit.error} className="mt-3" /> : null}

      <LiveRegion>{announcement}</LiveRegion>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Finish this review?"
        description={`You haven't checked ${pluralize(unchecked, "question")}. Unchecked questions count as not answered.`}
        confirmLabel="Finish review"
        cancelLabel="Keep reviewing"
        onConfirm={doSubmit}
        loading={submit.isPending}
      >
        <InlineError error={submit.error} />
      </ConfirmDialog>
    </>
  );
}
