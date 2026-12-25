"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Attempt } from "@semms/api";
import { useAttempt, useStartAttempt, useStartTopicReview } from "@semms/api/react";
import { ASSESSMENT_KIND_LABEL, COPY, formatPercent, formatXpDelta } from "@semms/core";
import { XpProgressCard } from "@/components/xp/xp-progress";
import { ResultQuestion } from "@/components/attempt/result-question";
import { XpCapNotice } from "@/components/lesson/xp-cap-notice";
import { ReportDialog } from "@/components/report-dialog";
import { FocusBar } from "@/components/shell/focus-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FooterBar, Group, Screen } from "@/components/ui/list";
import { ScoreRing } from "@/components/ui/score-ring";
import { ErrorState, InlineError, LoadingState, Spinner } from "@/components/ui/states";
import { useAnalytics } from "@/lib/analytics";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { useServerCountdown } from "@/lib/hooks";

export default function AttemptResultsPage() {
  const { id } = useParams<{ id: string }>();
  const attempt = useAttempt(id);
  const remaining = useServerCountdown(attempt.data?.expires_at);

  if (!attempt.data) {
    if (attempt.isError) {
      return (
        <ErrorState
          error={attempt.error}
          onRetry={() => void attempt.refetch()}
          action={
            <Button asChild variant="outline">
              <Link href="/home">Back to Home</Link>
            </Button>
          }
        />
      );
    }
    return <LoadingState variant="assessment" label="Loading your results…" />;
  }

  const data = attempt.data;
  if (data.status === "active") {
    if (data.expires_at && remaining <= 0) return <GradingPoller attemptId={id} />;
    return (
      <Alert
        tone="info"
        title="This attempt is still in progress"
        action={
          <Button asChild>
            <Link href={`/attempts/${id}`}>Back to the attempt</Link>
          </Button>
        }
      >
        Results appear after you submit.
      </Alert>
    );
  }
  return <Results attempt={data} />;
}

const POLL_LIMIT_MS = 30_000;

function GradingPoller({ attemptId }: { attemptId: string }) {
  const [timedOut, setTimedOut] = useState(false);
  const poll = useAttempt(attemptId, { refetchInterval: timedOut ? false : 2000 });

  useEffect(() => {
    if (timedOut) return;
    const t = window.setTimeout(() => setTimedOut(true), POLL_LIMIT_MS);
    return () => window.clearTimeout(t);
  }, [timedOut]);

  return (
    <Alert tone="info" role="status" title={COPY.learning.expired}>
      {timedOut ? (
        <div className="flex flex-col gap-3">
          <p>Grading is taking longer than usual. Your saved answers are safe.</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => {
                setTimedOut(false);
                void poll.refetch();
              }}
            >
              Check again
            </Button>
            <ReportDialog targetType="technical" triggerLabel="Contact support" />
          </div>
        </div>
      ) : (
        <Spinner label="Grading…" />
      )}
    </Alert>
  );
}

function Results({ attempt }: { attempt: Attempt }) {
  const router = useRouter();
  const analytics = useAnalytics();
  const start = useStartAttempt();
  const scheduled = useStartTopicReview();
  const result = attempt.result;
  const total = result?.total_count ?? attempt.total_count;
  const correct = result?.correct_count ?? 0;
  const firstIncorrect = attempt.questions.find((q) => q.feedback && !(q.feedback.is_correct && q.saved));
  const [reteachTargets, setReteachTargets] = useState<Record<string, { lesson_id: string; lesson_title: string }>>({});
  useEffect(() => {
    let current = true;
    void getBrowserSupabase().rpc("get_result_reteach_targets_v1", { p_attempt_id: attempt.attempt_id })
      .then(({ data, error }) => {
        if (!current || error) return;
        const items = (data?.items ?? []) as { question_version_id: string; lesson_id: string; lesson_title: string }[];
        setReteachTargets(Object.fromEntries(items.map(item => [item.question_version_id, { lesson_id: item.lesson_id, lesson_title: item.lesson_title }])));
      });
    return () => { current = false; };
  }, [attempt.attempt_id]);


  const reviewMistakes = () => {
    if (!firstIncorrect) return;
    const el = document.getElementById(`result-q-${firstIncorrect.position}`);
    el?.scrollIntoView({ block: "start" });
    el?.focus({ preventScroll: true });
  };

  const tryAgain = () => {
    if (attempt.kind === "practice") {
      router.push(`/study/courses/${attempt.offering_id}/assessments`);
      return;
    }
    if (attempt.xp_review_stage && attempt.lesson_id) {
      scheduled.mutate({ lessonId: attempt.lesson_id, stage: attempt.xp_review_stage }, {
        onSuccess: (a) => router.push(`/attempts/${a.attempt_id}`),
      });
      return;
    }
    start.mutate(
      { assessmentVersionId: attempt.assessment_version_id },
      {
        onSuccess: (a) => {
          analytics.track({ name: "attempt_started", assessment_kind: a.kind, attempt_id: a.attempt_id });
          router.push(`/attempts/${a.attempt_id}`);
        },
      },
    );
  };

  const percent = Number(result?.percent ?? 0);
  const headline = attempt.status === "voided" ? "Result corrected" : percent >= 80 ? "Great work" : percent >= 50 ? "Good work" : "Keep practising";

  return (
    <>
      <FocusBar title="Results" closeHref={`/study/courses/${attempt.offering_id}`} closeLabel="Back to course" />
      <Screen narrow className="focus-screen">
        <section className="group-box result-head">
          <ScoreRing value={correct} max={total} tone={percent >= 50 ? "good" : "low"} />
          <h2>{headline}</h2>
          <p>{ASSESSMENT_KIND_LABEL[attempt.kind]}: {attempt.title}</p>
          <dl className="stat-strip">
            <div><dt>score</dt><dd>{formatPercent(result?.percent, Number.isInteger(result?.percent ?? 0) ? 0 : 1)}</dd></div>
            <div><dt>answered</dt><dd>{result?.answered_count ?? 0} of {total}</dd></div>
            <div><dt>XP</dt><dd>{formatXpDelta(result?.xp_awarded).replace(/ ?XP$/i, "")}</dd></div>
          </dl>
        </section>

        {attempt.status === "voided" ? (
          <Alert tone="warning" title="This result was corrected by an administrator">
            {result?.voided_reason ?? "Any XP from this attempt was adjusted."}
          </Alert>
        ) : null}
        {attempt.status === "expired" ? (
          <Alert tone="info" title="Time ended">
            Only answers saved before the timer ended were graded.
          </Alert>
        ) : null}
        {result?.xp_capped ? <XpCapNotice /> : null}
        {result?.xp_awarded === 0 && attempt.status !== "voided" ? <Group padded><p className="text-sm text-ink-muted">{attempt.status === "expired" ? "Expired attempts do not earn XP. Submit a completed attempt to earn XP." : "Practice quizzes and mock exams award XP for correct answers. Topic checks reward improvements. Scheduled reviews require at least 80% and award XP once per stage."}</p></Group> : null}
        <InlineError error={start.error ?? scheduled.error} />

        <Group title="Corrections">
          {attempt.questions.map((q) => (
            <ResultQuestion key={q.question_version_id} question={q} study={attempt.kind === "practice" || attempt.kind === "review"} total={attempt.questions.length} reteach={reteachTargets[q.question_version_id]} />
          ))}
        </Group>
        <XpProgressCard compact />
        <FooterBar>
          <Button variant={firstIncorrect ? "outline" : "primary"} onClick={tryAgain} loading={start.isPending || scheduled.isPending} disabled={Boolean(attempt.xp_review_stage && correct * 5 >= total * 4)}>{attempt.kind === "practice" ? "New quiz" : "Try again"}</Button>
          {firstIncorrect ? <Button onClick={reviewMistakes}>See mistakes</Button> : null}
        </FooterBar>
      </Screen>
    </>
  );
}
