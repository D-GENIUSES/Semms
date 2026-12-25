"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { type CourseAssessment, isApiError } from "@semms/api";
import { useCourseOverview, useStartAttempt } from "@semms/api/react";
import { ASSESSMENT_KIND_LABEL, ASSESSMENT_XP_COPY, COPY, formatDuration, pluralize } from "@semms/core";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FooterBar, Group, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { useAnalytics } from "@/lib/analytics";

export default function AssessmentIntroPage() {
  return (
    <Suspense fallback={<LoadingState variant="assessment" label="Loading assessment…" />}>
      <AssessmentIntro />
    </Suspense>
  );
}

function AssessmentIntro() {
  const { versionId } = useParams<{ versionId: string }>();
  const offering = useSearchParams().get("offering") ?? undefined;
  const overview = useCourseOverview(offering);

  if (!offering) {
    return (
      <EmptyState
        title="We couldn't find this assessment"
        description="Open assessments from a course page in Study."
        action={
          <Button asChild>
            <Link href="/home">Go to Home</Link>
          </Button>
        }
      />
    );
  }

  const back = <ScreenBar back={`/study/courses/${offering}`} />;

  if (overview.isPending) {
    return (
      <>
        {back}
        <LoadingState variant="assessment" label="Loading assessment…" />
      </>
    );
  }
  if (overview.isError) {
    const removed = isApiError(overview.error, "CONTENT_UNAVAILABLE");
    return (
      <>
        {back}
        {removed ? (
          <EmptyState
            title={COPY.empty.contentRemoved}
            action={
              <Button asChild>
                <Link href="/home">Back to Home</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
        )}
      </>
    );
  }

  const assessment = overview.data.assessments.find((a) => a.assessment_version_id === versionId);
  if (!assessment) {
    return (
      <>
        {back}
        <EmptyState
          title="This assessment has been updated"
          description="It may have a newer version or be under review. Choose it again from the course page."
          action={
            <Button asChild>
              <Link href={`/study/courses/${offering}`}>Open course</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <>
      {back}
      <Intro key={assessment.assessment_version_id} assessment={assessment} courseTitle={overview.data.course.title} />
    </>
  );
}

function xpRule(a: CourseAssessment): string {
  if (a.kind === "practice" || a.kind === "mock") return ASSESSMENT_XP_COPY[a.kind];
  const max = 20;
  return `Up to ${max} XP based on your best score. Improve your best to earn the difference.`;
}

function Intro({ assessment: a, courseTitle }: { assessment: CourseAssessment; courseTitle: string }) {
  const router = useRouter();
  const analytics = useAnalytics();
  const start = useStartAttempt();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const customizable = a.kind === "mock" || a.kind === "practice";
  const configuring = customizable && !a.active_attempt_id;
  const [questionCount, setQuestionCount] = useState(String(Math.min(30, a.question_count)));
  const [minutes, setMinutes] = useState("30");
  const [untimed, setUntimed] = useState(a.kind === "practice");
  const count = configuring ? Number(questionCount) : a.question_count;
  const duration = configuring ? (untimed ? null : Number(minutes) * 60) : a.duration_seconds;
  const validCount = Number.isInteger(count) && count >= 1 && count <= a.question_count;
  const validTime = duration === null || (Number.isInteger(Number(minutes)) && Number(minutes) >= 1 && Number(minutes) <= 240);
  const valid = !configuring || (validCount && validTime);
  const timed = duration !== null;
  const activeId = isApiError(start.error, "ATTEMPT_ACTIVE") ? start.error.field_errors?.attempt_id : undefined;
  const activeFromError = typeof activeId === "string" ? activeId : null;

  const begin = () =>
    start.mutate(
      { assessmentVersionId: a.assessment_version_id, ...(configuring ? { questionCount: count, durationSeconds: duration } : {}) },
      {
        onSuccess: (attempt) => {
          analytics.track({ name: "attempt_started", assessment_kind: attempt.kind, attempt_id: attempt.attempt_id });
          router.push(`/attempts/${attempt.attempt_id}`);
        },
      },
    );

  return (
    <>
      <Screen narrow>
        <section className="group-box">
          <div className="lesson-head"><h2>{a.title}</h2><p>{ASSESSMENT_KIND_LABEL[a.kind]}, {courseTitle}</p></div>
          <dl className="stat-strip">
            <div><dt>questions</dt><dd>{validCount ? count : "?"}</dd></div>
            <div><dt>time limit</dt><dd>{timed ? validTime ? formatDuration(duration) : "?" : "None"}</dd></div>
          </dl>
        </section>
        {configuring ? <Group title="Choose your session" padded>
          <fieldset disabled={start.isPending} className="flex flex-col gap-4">
            <legend className="sr-only">Choose your session</legend>
            <Field id="attempt-count" label="Number of questions" hint={`Choose 1 to ${a.question_count}. They are picked at random.`} error={validCount ? undefined : `Enter a whole number from 1 to ${a.question_count}.`}>
              <Input type="number" inputMode="numeric" min={1} max={a.question_count} step={1} value={questionCount} onChange={event => setQuestionCount(event.target.value)} />
            </Field>
            {!untimed ? <Field id="attempt-minutes" label="Time limit (minutes)" hint="Choose 1 to 240 minutes. The timer keeps running if you leave." error={!validTime ? "Enter a whole number from 1 to 240." : undefined}>
              <Input type="number" inputMode="numeric" min={1} max={240} step={1} value={minutes} onChange={event => setMinutes(event.target.value)} />
            </Field> : null}
            {a.kind === "practice" ? <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold">No time limit<input type="checkbox" className="check-box" checked={untimed} onChange={event => setUntimed(event.target.checked)} /></label> : null}
          </fieldset>
        </Group> : null}
        <Group title="Good to know" padded>
          <ul className="plain-points">
            {a.active_attempt_id ? <li>You already started. You will go back to the same questions and time.</li> : null}
            {timed && !a.active_attempt_id ? <li>{COPY.learning.timerRule}</li> : null}
            <li>{a.feedback_mode === "immediate" ? "You see if you are right after each answer. Your first checked answer counts." : "You see your score and the explanations after you submit."}</li>
            <li>{xpRule(a)} {COPY.learning.capReset}</li>
            {a.lesson_id ? <li>Harder questions open after you master this lesson, so a quiz can be shorter until then.</li> : null}
            <li>Your answers save as you go.</li>
          </ul>
          {activeFromError ? (
            <Alert
              tone="info"
              title="You already have an attempt in progress"
              action={
                <Button asChild size="sm">
                  <Link href={`/attempts/${activeFromError}`}>Resume attempt</Link>
                </Button>
              }
            />
          ) : (
            <InlineError error={start.error} />
          )}
        </Group>
        <FooterBar>
          {a.active_attempt_id ? (
            <Button asChild><Link href={`/attempts/${a.active_attempt_id}`}>Resume</Link></Button>
          ) : (
            <Button disabled={!valid} loading={start.isPending && !confirmOpen} onClick={() => (timed ? setConfirmOpen(true) : begin())}>Start</Button>
          )}
        </FooterBar>
      </Screen>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Start the timer?"
        description="The timer starts now and keeps running if you leave."
        confirmLabel="Start now"
        onConfirm={begin}
        loading={start.isPending}
      >
        <p className="text-sm text-ink-muted">
          {formatDuration(duration)} for {pluralize(count, "question")}. {COPY.learning.timerRule}
        </p>
        <InlineError error={start.error} />
      </ConfirmDialog>
    </>
  );
}
