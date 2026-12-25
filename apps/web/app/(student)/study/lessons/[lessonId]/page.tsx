"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, Layers, ListChecks, NotebookPen, RefreshCw, Volume2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { type CompleteLessonResult, isApiError, type Lesson } from "@semms/api";
import { useCompleteLesson, useCourseOverview, useHomeSummary, useLesson, useProfile, useStartLesson } from "@semms/api/react";
import { briefFlashcardBack, COPY, formatDate, formatXpDelta } from "@semms/core";
import { FIRST_LESSON_CELEBRATION_MS } from "@/components/lesson/first-lesson-celebration";
import { LessonStepper } from "@/components/lesson/lesson-stepper";
import { ListenBar, useLessonVoice } from "@/components/lesson/listen";
import { LessonClips } from "@/components/lesson/lesson-clips";
import { XpCapNotice } from "@/components/lesson/xp-cap-notice";
import { ReportDialog } from "@/components/report-dialog";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DoneTick } from "@/components/ui/done-tick";
import { CenterStage, FooterBar, Group, IconLead, Row, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { useAnalytics } from "@/lib/analytics";
import { buildExamFlashcards, lessonCardText } from "@/lib/lesson-exam-cards";
import { playLessonCompleteSound } from "@/lib/feedback-sounds";
import { emitStreakCelebrationForActivity } from "@/lib/emit-streak-celebration";
import { shouldCelebrateStreak } from "@/lib/streak-celebration";

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const lesson = useLesson(lessonId);

  if (lesson.data) return <LessonReader key={lesson.data.lesson_id} lesson={lesson.data} />;

  if (lesson.isError) {
    if (isApiError(lesson.error, "CONTENT_UNAVAILABLE") || isApiError(lesson.error, "NOT_ENROLLED")) {
      const removed = isApiError(lesson.error, "CONTENT_UNAVAILABLE");
      return (
        <div className="mx-auto max-w-reading">
          <EmptyState
            title={removed ? COPY.empty.contentRemoved : "Enroll to read this lesson"}
            description={
              removed
                ? "This lesson isn't available right now. Please check back later."
                : "This lesson belongs to a course you're not enrolled in."
            }
            action={
              <Button asChild>
                <Link href="/home">Back to Home</Link>
              </Button>
            }
          />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-reading">
        <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-reading">
      <LoadingState variant="lesson" label="Loading lesson…" lines={5} />
    </div>
  );
}

function LessonReader({ lesson }: { lesson: Lesson }) {
  const analytics = useAnalytics();
  const course = useCourseOverview(lesson.offering_id);
  const start = useStartLesson();
  const home = useHomeSummary();
  const profile = useProfile();
  const [rereading, setRereading] = useState(false);
  const complete = useCompleteLesson({ firstLessonCelebrationMs: FIRST_LESSON_CELEBRATION_MS });
  const examCards = useMemo(() => {
    if (lesson.flashcards?.length) {
      return lesson.flashcards
        .map((card, index) => ({
          id: `${lesson.lesson_id}-fc-${index}`,
          front: lessonCardText(card.front),
          back: briefFlashcardBack(card.back),
          tag: (card.tag as "focus" | "section" | "tip" | "checkpoint" | "diagram" | "recap" | undefined) ?? "section",
        }))
        .filter((card) => card.front && card.back);
    }
    return buildExamFlashcards(lesson);
  }, [lesson]);

  const voice = useLessonVoice(lesson);

  const { mutate: startMutate } = start;
  const startedFor = useRef<string | null>(null);
  const alreadyCompleted = lesson.progress?.state === "completed";
  useEffect(() => {
    if (alreadyCompleted || startedFor.current === lesson.lesson_version_id) return;
    startedFor.current = lesson.lesson_version_id;
    startMutate(lesson.lesson_version_id, {
      onSuccess: (r) => analytics.track({ name: "lesson_started", lesson_id: r.lesson_id }),
    });
  }, [alreadyCompleted, lesson.lesson_version_id, startMutate, analytics]);

  const markComplete = (retry = false) => {
    const previousStreak = home.data?.streak;
    void complete.mutateAsync(
      retry && complete.variables ? complete.variables : { lessonVersionId: lesson.lesson_version_id },
    ).then((r) => {
      if (shouldCelebrateStreak(r) && profile.data?.id) {
        emitStreakCelebrationForActivity(profile.data.id, previousStreak, r.streak, `lesson:${r.lesson_id}`);
      }
      if (!r.already_completed) {
        analytics.track({ name: "lesson_completed", lesson_id: r.lesson_id, xp_awarded: r.xp_awarded });
        if (!shouldCelebrateStreak(r)) playLessonCompleteSound();
      }
    }).catch(() => undefined);
  };

  const completedAt = complete.data?.completed_at ?? lesson.progress?.completed_at ?? null;
  const isCompleted = Boolean(complete.data) || alreadyCompleted;
  const reviewHref = lesson.review
    ? `/study/assessments/${lesson.review.assessment_version_id}?offering=${lesson.offering_id}`
    : null;
  const hasBlockContent = lesson.blocks.length > 0;
  const hasStructuredMaths = lesson.blocks.some(block => block.type === "worked_example" || block.type === "equation");
  const canMarkComplete = isCompleted || alreadyCompleted || hasStructuredMaths || hasBlockContent;

  const lessonNumber = course.data?.modules.flatMap((module) => module.lessons).findIndex((item) => item.lesson_id === lesson.lesson_id) ?? -1;
  const lessonTotal = course.data?.progress.lessons_total ?? 0;
  const back = `/study/courses/${lesson.offering_id}`;
  const about = [lessonNumber >= 0 && lessonTotal ? `Lesson ${lessonNumber + 1} of ${lessonTotal}` : null, `${lesson.estimated_minutes} min`, isCompleted ? "Done" : null].filter(Boolean).join(", ");

  if (complete.data && !complete.data.already_completed && !rereading) {
    return <LessonDone
      title={lesson.title}
      result={complete.data}
      done={course.data ? `${course.data.progress.lessons_completed} of ${lessonTotal}` : null}
      reviewHref={reviewHref}
      nextHref={lesson.next_lesson_id ? `/study/lessons/${lesson.next_lesson_id}` : null}
      courseHref={back}
      onReadAgain={() => setRereading(true)}
    />;
  }

  return (
    <Screen narrow className="lesson-study">
      <ScreenBar title={course.data?.course.code ?? "Lesson"} back={back} />
      <ScreenActions>
        {examCards.length > 0 ? <Link className="notification-button" aria-label="Flashcards" href={`${back}/flashcards`}><Layers size={22} strokeWidth={1.9} aria-hidden /></Link> : null}
        <Link className="notification-button" aria-label="Notes" href={`${back}/notes`}><NotebookPen size={22} strokeWidth={1.9} aria-hidden /></Link>
      </ScreenActions>
      <article className="screen-column">
        <header className="group-box lesson-head">
          <h2>{lesson.title}</h2>
          <p>{about}</p>
          {lesson.objective ? <p className="lesson-objective">{lesson.objective}</p> : null}
          {hasBlockContent && voice.supported && !voice.open ? <Button variant="outline" size="sm" className="mt-3" onClick={voice.start}><Volume2 aria-hidden /> Listen to this lesson</Button> : null}
        </header>

        {hasBlockContent ? (
          <>
            <section aria-label="Document pages"><LessonStepper key={lesson.lesson_version_id} blocks={lesson.blocks} lessonId={lesson.lesson_id} version={lesson.lesson_version_id} /></section>
            <Group title="Videos"><LessonClips lesson={lesson} embedded /></Group>
          </>
        ) : (
          <EmptyState title="This lesson has no content yet" description={COPY.empty.contentRemoved} />
        )}

        <nav aria-label="Lesson navigation" className="group-box">
          {reviewHref ? <Row href={reviewHref} lead={<IconLead icon={ListChecks} tone="green" />} title="Quiz me on this lesson" sub="Check what you remember" /> : null}
          {lesson.previous_lesson_id ? <Row href={`/study/lessons/${lesson.previous_lesson_id}`} lead={<IconLead icon={ArrowLeft} />} title="Previous lesson" /> : null}
          {lesson.next_lesson_id ? <Row href={`/study/lessons/${lesson.next_lesson_id}`} lead={<IconLead icon={ArrowRight} />} title="Next lesson" /> : null}
          <div className="lesson-report"><ReportDialog targetType="lesson" targetId={lesson.lesson_id} triggerLabel="Report a problem" /></div>
        </nav>

        {complete.isError ? (
          <Group padded>
            <InlineError error={complete.error} />
            <Button variant="outline" onClick={() => markComplete(true)} loading={complete.isPending}><RefreshCw aria-hidden /> Try again</Button>
          </Group>
        ) : null}
        <div role="status" aria-live="polite">
          {complete.data?.already_completed ? <Alert tone="info" title="You've already completed this lesson">No additional XP is awarded for repeat completions.</Alert> : null}
        </div>
      </article>
      <FooterBar className={voice.open ? "with-listen" : undefined}>
        {voice.open ? <ListenBar voice={voice} /> : null}
        {isCompleted ? <>
          {reviewHref ? <Button asChild variant="outline"><Link href={reviewHref}>Quiz me</Link></Button> : null}
          {lesson.next_lesson_id
            ? <Button asChild><Link href={`/study/lessons/${lesson.next_lesson_id}`}>Next lesson</Link></Button>
            : <Button asChild><Link href={back}>Back to course</Link></Button>}
        </> : <Button onClick={() => markComplete()} loading={complete.isPending} disabled={complete.isError || !canMarkComplete}><CheckCircle2 aria-hidden /> Mark as done</Button>}
      </FooterBar>
      {completedAt ? <p className="sr-only">Completed {formatDate(completedAt)}</p> : null}
    </Screen>
  );
}

/** A tick that draws itself, what was earned, and what to do next. */
function LessonDone({ title, result, done, reviewHref, nextHref, courseHref, onReadAgain }: { title: string; result: CompleteLessonResult; done: string | null; reviewHref: string | null; nextHref: string | null; courseHref: string; onReadAgain: () => void }) {
  return (
    <Screen narrow className="lesson-done">
      <ScreenBar title="Lesson done" back={courseHref} />
      <CenterStage>
        <DoneTick />
        <h2>Lesson done</h2>
        <p>{title}</p>
        <dl className="stat-strip stat-box">
          <div><dt>XP</dt><dd>{result.xp_awarded > 0 ? formatXpDelta(result.xp_awarded).replace(/ ?XP$/i, "") : "0"}</dd></div>
          <div><dt>day streak</dt><dd>{result.streak.current}</dd></div>
          {done ? <div><dt>lessons</dt><dd>{done}</dd></div> : null}
        </dl>
        {result.xp_awarded === 0 && reviewHref ? <p>Take the quiz on this lesson to earn up to 20 XP.</p> : null}
        {result.xp_capped ? <XpCapNotice /> : null}
        <button type="button" className="text-action" onClick={onReadAgain}>Read it again</button>
      </CenterStage>
      <FooterBar>
        {reviewHref ? <Button asChild variant="outline"><Link href={reviewHref}>Quiz me on this</Link></Button> : null}
        <Button asChild><Link href={nextHref ?? courseHref}>{nextHref ? "Next lesson" : "Back to course"}</Link></Button>
      </FooterBar>
    </Screen>
  );
}
