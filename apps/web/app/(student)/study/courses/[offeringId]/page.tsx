"use client";

import { BookOpen, Check, ClipboardCheck, ClipboardList, Clock3, FileText, Layers, ListChecks, NotebookPen, Trophy, Video } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type CourseOverview, isApiError } from "@semms/api";
import { useCourseOverview, useEnrollCourse, usePastPapers } from "@semms/api/react";
import { COPY } from "@semms/core";
import { ModuleLessons } from "@/components/home/course-learning-map";
import { CourseLightAssignments } from "@/components/lesson/course-light-assignments";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { Progress } from "@/components/ui/misc";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { resolveContinueLessonId } from "@/lib/continue-lesson";

export default function CourseOverviewPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const router = useRouter();
  const overview = useCourseOverview(offeringId);
  const enroll = useEnrollCourse();

  useEffect(() => {
    const resolved = overview.data?.offering_id;
    if (resolved && resolved !== offeringId) {
      router.replace(`/study/courses/${resolved}`);
    }
  }, [overview.data?.offering_id, offeringId, router]);

  if (overview.data && overview.data.offering_id !== offeringId) {
    return (
      <>
        <LoadingState variant="course" label="Opening your course…" />
      </>
    );
  }

  if (overview.data) return <Overview data={overview.data} />;

  if (overview.isError) {
    if (isApiError(overview.error, "NOT_ENROLLED")) {
      return (
        <>
            <EmptyState
            title="Enroll to open this course"
            description="You need to be enrolled to see lessons, assessments and your progress."
            action={
              <div className="flex flex-col items-center gap-2">
                <Button
                  loading={enroll.isPending}
                  onClick={() =>
                    enroll.mutate({ offeringId }, { onSuccess: () => void overview.refetch() })
                  }
                >
                  Enroll in this course
                </Button>
                <InlineError error={enroll.error} />
              </div>
            }
          />
        </>
      );
    }
    if (isApiError(overview.error, "CONTENT_UNAVAILABLE")) {
      return (
        <>
            <EmptyState
            title={COPY.empty.contentRemoved}
            description="This course isn't available right now. Please check back later."
            action={
              <Button asChild>
                <Link href="/study">Back to Study</Link>
              </Button>
            }
          />
        </>
      );
    }
    return (
      <>
        <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
      </>
    );
  }

  return (
    <>
      <LoadingState variant="course" label="Loading course…" />
    </>
  );
}

type Tab = "learn" | "practise" | "work";
const tabs: { key: Tab; label: string }[] = [{ key: "learn", label: "Learn" }, { key: "practise", label: "Practise" }, { key: "work", label: "My work" }];

function Overview({ data }: { data: CourseOverview }) {
  const [tab, setTab] = useState<Tab>("learn");
  const base = `/study/courses/${data.offering_id}`;
  const { lessons_completed: done, lessons_total: total, percent } = data.progress;
  const about = [data.unit_count != null ? `${data.unit_count} ${data.unit_count === 1 ? "unit" : "units"}` : null, total ? `${done} of ${total} lessons done` : "Lessons coming soon"].filter(Boolean).join(", ");

  return (
    <Screen narrow>
      <ScreenBar title={data.course.code} back="/study" />
      <div className="course-head">
        <header className="course-band">
          <h2>{data.course.title}</h2>
          <p>{about}</p>
          <Progress value={percent} label="Course progress" tone={percent >= 100 ? "success" : "brand"} />
        </header>
        <div className="section-tabs" role="tablist" aria-label="Course sections">
          {tabs.map(({ key, label }) => <button key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={tab === key} aria-controls="course-panel" onClick={() => setTab(key)}>{label}</button>)}
        </div>
      </div>
      <div id="course-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="screen-column">
        {tab === "learn" ? <Learn data={data} base={base} /> : tab === "practise" ? <Practise data={data} base={base} /> : <MyWork data={data} base={base} />}
      </div>
    </Screen>
  );
}

function Learn({ data, base }: { data: CourseOverview; base: string }) {
  const continueLessonId = resolveContinueLessonId(data.modules);
  const index = Math.max(0, data.modules.findIndex((module) => module.lessons.some((lesson) => lesson.lesson_id === continueLessonId)));
  const current = data.modules[index];
  return <>
    {current ? (
      <Group title={`${index + 1}. ${current.title}`} action={<Link href={`${base}/outline`}>Outline</Link>}>
        <ModuleLessons module={current} continueLessonId={continueLessonId} />
      </Group>
    ) : (
      <Group title="Lessons"><div className="group-body"><p className="text-ink-muted">Lessons for this course are on the way. You can use the course material and past questions for now.</p></div></Group>
    )}
    <Group>
      <Row href={`${base}/materials`} lead={<IconLead icon={BookOpen} tone="blue" />} title="Course material" sub="Read lessons as documents" />
      <Row href={`${base}/videos`} lead={<IconLead icon={Video} tone="pink" />} title="Videos" sub="Explanations picked for this course" />
    </Group>
    {data.course.description ? <Group title="About this course" padded><p className="text-ink-muted">{data.course.description}</p></Group> : null}
  </>;
}

function Practise({ data, base }: { data: CourseOverview; base: string }) {
  const papers = usePastPapers(data.offering_id);
  const lessons = data.progress.lessons_total;
  return <>
    <Group>
      <Row href={`${base}/assessments`} lead={<IconLead icon={Check} tone="green" />} title="Topic quiz" sub="Pick topics and number of questions" />
      <Row href={`${base}/assessments?tab=mock`} lead={<IconLead icon={Clock3} tone="amber" />} title="Mock exam" sub="Timed, like the real thing" />
      <Row href={`${base}/flashcards`} lead={<IconLead icon={Layers} tone="blue" />} title="Flashcards" sub={lessons ? `From ${lessons} ${lessons === 1 ? "lesson" : "lessons"}` : "Quick recall"} />
      <Row href={`${base}/assessments?tab=challenges`} lead={<IconLead icon={Trophy} tone="pink" />} title="Challenges" sub="Compete with your class" />
    </Group>
    <Group title="Past questions" action={papers.data?.length ? <Link href={`${base}/past-questions`}>See all</Link> : undefined}>
      {papers.data?.slice(0, 4).map((paper) => <Row key={paper.id} href={`${base}/past-questions/${paper.id}`} lead={<IconLead icon={FileText} tone="blue" />} title={paper.title} sub={`${paper.questionCount} ${paper.questionCount === 1 ? "question" : "questions"}`} trail={<RowValue strong>Start</RowValue>} />)}
      {papers.isPending ? <div className="group-body"><p className="text-ink-muted" role="status">Loading past questions…</p></div> : null}
      {papers.isError ? <div className="group-body"><InlineError error={papers.error} /></div> : null}
      {papers.data && !papers.data.length ? <div className="group-body"><p className="text-ink-muted">No past questions for this course yet.</p></div> : null}
    </Group>
  </>;
}

function MyWork({ data, base }: { data: CourseOverview; base: string }) {
  const marked = data.assessments.filter((item) => item.completed_attempts > 0);
  return <>
    <Group title="From your lecturer">
      <Row href={`${base}/assessments?tab=class-quizzes`} lead={<IconLead icon={ClipboardList} tone="green" />} title="Class quizzes" sub="Tests set by your lecturer" />
      <Row href={`${base}/assignments`} lead={<IconLead icon={ClipboardCheck} tone="blue" />} title="Assignments" sub="Work to hand in" />
    </Group>
    <CourseLightAssignments offeringId={data.offering_id} />
    <Group title="Notes">
      <Row href={`${base}/notes`} lead={<IconLead icon={NotebookPen} tone="blue" />} title="My course notes" sub="Saved to your account" />
    </Group>
    {marked.length ? <Group title="Done">
      {marked.map((item) => <Row key={item.assessment_version_id} href={`/study/assessments/${item.assessment_version_id}`} lead={<IconLead icon={ListChecks} tone="green" />} title={item.title} sub={`${item.completed_attempts} ${item.completed_attempts === 1 ? "attempt" : "attempts"}`} trail={item.best_percent != null ? <RowValue strong>Best {item.best_percent}%</RowValue> : undefined} />)}
    </Group> : null}
  </>;
}
