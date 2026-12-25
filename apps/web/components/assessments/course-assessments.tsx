"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, ClipboardList, ListChecks, Trophy } from "lucide-react";

const CourseQuizzes = dynamic(
  () => import("@/components/lecturer-quizzes/course-quizzes").then((m) => m.CourseQuizzes),
  { loading: () => <p className="text-sm text-ink-muted" role="status">Loading class quizzes…</p> },
);
import { type CourseAssessment, type CourseOverview, type LecturerQuizList, isApiError } from "@semms/api";
import { useCourseQuizzes, useStartAttempt, useStartTopicQuiz, useTopicQuizOptions } from "@semms/api/react";
import { ASSESSMENT_XP_COPY, formatDuration, pluralize } from "@semms/core";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { FooterBar, Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/dialog";
import { api as challengeApi, Failure, Paging } from "@/components/challenges/course-challenges";
import { useAnalytics } from "@/lib/analytics";

const tabs = [
  { id: "quiz", label: "Topic quiz" },
  { id: "mock", label: "Mock exam" },
  { id: "challenges", label: "Challenges" },
  { id: "class-quizzes", label: "Class" },
] as const;

export function CourseAssessments({
  data, initialTab, initialQuizList, quizListError,
}: {
  data: CourseOverview;
  initialTab?: (typeof tabs)[number]["id"];
  initialQuizList?: LecturerQuizList;
  quizListError?: string;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [requested, setRequested] = useState("20");
  const [chosenMock, setChosenMock] = useState("");
  const active = tabs.find(item => item.id === initialTab) ?? tabs[0];
  const base = `/study/courses/${data.offering_id}/assessments`;
  return (
    <Screen narrow>
      <ScreenBar title={`${data.course.code} tests`} />
      <nav className="section-tabs" aria-label="Assessment types">
        {tabs.map(({ id, label }) => <Link key={id} href={`${base}?tab=${id}`} replace aria-current={active.id === id ? "page" : undefined}>{label}</Link>)}
      </nav>
      {quizListError?.startsWith("FORBIDDEN") ? <Group padded><p className="text-ink-muted" role="status">Enroll in this course to see class quizzes. Topic quizzes may still be available.</p></Group> : null}
      {active.id !== "class-quizzes" ? <ClassQuizBanner offeringId={data.offering_id} initialQuizList={initialQuizList} href={`${base}?tab=class-quizzes`} /> : null}
      {active.id === "quiz" ? <TopicQuiz data={data} selected={selected} setSelected={setSelected} requested={requested} setRequested={setRequested} />
        : active.id === "mock" ? <MockExam assessments={data.assessments.filter(a => a.kind === "mock")} chosen={chosenMock} setChosen={setChosenMock} />
          : active.id === "challenges" ? <CompactChallenges offeringId={data.offering_id} />
            : <CourseQuizzes offering={data.offering_id} initialList={initialQuizList} compact />}
    </Screen>
  );
}

function ClassQuizBanner({ offeringId, initialQuizList, href }: {
  offeringId: string;
  initialQuizList?: LecturerQuizList;
  href: string;
}) {
  const list = useCourseQuizzes(offeringId, 0, initialQuizList);
  const visible = (list.data?.items ?? []).filter(q => q.state === "open" || q.state === "upcoming" || q.state === "closed");
  if (!list.isSuccess || !visible.length) return null;
  const openCount = visible.filter(q => q.state === "open").length;
  return <Group><Row href={href} highlight lead={<IconLead icon={ClipboardList} tone="green" />} title={openCount ? `${pluralize(openCount, "class quiz", "class quizzes")} open now` : `${pluralize(visible.length, "class quiz", "class quizzes")} available`} sub="From your lecturer" /></Group>;
}

function ActiveAttempt({ error }: { error: unknown }) {
  const attemptId = isApiError(error, "ATTEMPT_ACTIVE") ? error.field_errors?.attempt_id : null;
  return typeof attemptId === "string" ? <Button asChild variant="secondary" size="sm"><Link href={`/attempts/${attemptId}`}>Resume current attempt</Link></Button> : null;
}

function TopicQuiz({ data, selected, setSelected, requested, setRequested }: {
  data: CourseOverview;
  selected: string[];
  setSelected: (value: string[]) => void;
  requested: string;
  setRequested: (value: string) => void;
}) {
  const options = useTopicQuizOptions(data.offering_id);
  const start = useStartTopicQuiz();
  const router = useRouter();
  const analytics = useAnalytics();
  const topics = options.data?.topics ?? [];
  const modules = new Map<string, typeof topics>();
  for (const topic of topics) {
    const key = topic.module_id ?? topic.module_title;
    const group = modules.get(key) ?? [];
    group.push(topic);
    modules.set(key, group);
  }
  const courseTopics = topics.filter(topic => topic.question_count > 0).map(topic => topic.lesson_id);
  const available = topics.filter(t => selected.includes(t.lesson_id) && t.question_count > 0);
  const poolSize = available.reduce((sum, t) => sum + t.question_count, 0);
  const max = Math.min(100, poolSize);
  const count = Number(requested);
  const valid = selected.length > 0 && selected.length <= 30 && available.length === selected.length && Number.isInteger(count) && count >= selected.length && count <= max;
  const reviews = data.assessments.filter(a => a.kind === "review");

  function updateSelection(next: string[]) {
    setSelected(next);
    const total = topics.filter(topic => next.includes(topic.lesson_id)).reduce((sum, topic) => sum + topic.question_count, 0);
    setRequested(String(Math.min(Math.max(20, next.length), total, 100)));
  }

  function renderLesson(topic: (typeof topics)[number]) {
    const checked = selected.includes(topic.lesson_id);
    return (
      <label key={topic.lesson_id} className="row check-row">
        <span className="row-copy">
          <span className="row-title">{topic.title}</span>
          <span className="row-sub">{topic.question_count ? pluralize(topic.question_count, "question") : "Coming soon"}</span>
        </span>
        <input type="checkbox" className="check-box" checked={checked}
          disabled={topic.question_count === 0 || (selected.length >= 30 && !checked)}
          onChange={event => updateSelection(event.target.checked ? [...selected, topic.lesson_id] : selected.filter(id => id !== topic.lesson_id))} />
      </label>
    );
  }

  const begin = () => {
    if (!valid) return;
    start.mutate({ offeringId: data.offering_id, lessonIds: selected, questionCount: count }, {
      onSuccess: attempt => {
        analytics.track({ name: "attempt_started", assessment_kind: attempt.kind, attempt_id: attempt.attempt_id });
        router.push(`/attempts/${attempt.attempt_id}`);
      },
    });
  };
  return <>
    <Group
      title="Choose topics"
      action={courseTopics.length > 1 && courseTopics.length <= 30 ? <button type="button" disabled={start.isPending} onClick={() => updateSelection(available.length === courseTopics.length ? [] : courseTopics)}>{available.length === courseTopics.length ? "Clear" : "Select all"}</button> : undefined}
    >
      {options.isPending ? <p role="status" className="group-note">Loading topics…</p> : options.isError ? <ErrorState error={options.error} onRetry={() => void options.refetch()} /> : topics.length === 0 ? <p className="group-note">Topics will appear here when your course content is ready.</p> : (
        <fieldset disabled={start.isPending} className="min-w-0">
          <legend className="sr-only">Choose up to 30 topics to practise</legend>
          {[...modules].map(([key, group]) => {
            const first = group[0];
            if (!first) return null;
            if (group.length === 1) return renderLesson(first);
            const ids = group.filter(topic => topic.question_count > 0).map(topic => topic.lesson_id);
            const picked = ids.filter(id => selected.includes(id)).length;
            const allPicked = ids.length > 0 && picked === ids.length;
            const total = group.reduce((sum, topic) => sum + topic.question_count, 0);
            return (
              <details key={key} className="topic-group quiz-topics" open={modules.size === 1 || undefined}>
                <summary>
                  <span className="row-copy">
                    <span className="row-title">{first.module_title}</span>
                    <span className="row-sub">{total ? pluralize(total, "question") : "Coming soon"}{picked ? `, ${picked} selected` : ""}</span>
                  </span>
                  <ChevronDown className="topic-chevron" size={20} aria-hidden />
                </summary>
                {ids.length > 1 && modules.size > 1 ? (
                  <button type="button" className="text-action quiz-select-all" disabled={!allPicked && selected.length - picked + ids.length > 30}
                    onClick={() => updateSelection(allPicked ? selected.filter(id => !ids.includes(id)) : [...new Set([...selected, ...ids])])}>
                    {allPicked ? "Clear this topic" : "Select all in this topic"}
                  </button>
                ) : null}
                {group.map(renderLesson)}
              </details>
            );
          })}
        </fieldset>
      )}
    </Group>
    <Group padded>
      <Field id="quiz-count" label="Number of questions" hint={selected.length ? `Choose ${selected.length} to ${max}. Every topic you picked is included.` : "Pick at least one topic first."}>
        <Input type="number" inputMode="numeric" min={Math.max(1, selected.length)} max={max || 100} step={1} value={requested} onChange={e => setRequested(e.target.value)} disabled={!poolSize || start.isPending} />
      </Field>
      <p className="text-sm text-ink-muted">No time limit. Results and explanations appear after you submit. {ASSESSMENT_XP_COPY.practice}</p>
      <InlineError error={start.error} /><ActiveAttempt error={start.error} />
    </Group>
    {reviews.length > 0 ? <Group title="Topic checks">{reviews.map(a => <Row key={a.assessment_version_id} href={a.active_attempt_id ? `/attempts/${a.active_attempt_id}` : `/study/assessments/${a.assessment_version_id}?offering=${data.offering_id}`} lead={<IconLead icon={ListChecks} tone="green" />} title={a.title} sub={pluralize(a.question_count, "question")} trail={<RowValue strong>{a.active_attempt_id ? "Resume" : a.best_percent != null ? `Best ${a.best_percent}%` : "Start"}</RowValue>} />)}</Group> : null}
    <FooterBar>
      {options.data?.active_attempt_id
        ? <Button asChild><Link href={`/attempts/${options.data.active_attempt_id}`}>Resume your quiz</Link></Button>
        : <Button loading={start.isPending} disabled={!valid} onClick={begin}>Start quiz<span aria-live="polite" className="sr-only">, {selected.length} topics selected</span></Button>}
    </FooterBar>
  </>;
}

function MockExam({ assessments, chosen, setChosen }: {
  assessments: CourseAssessment[];
  chosen: string;
  setChosen: (value: string) => void;
}) {
  const assessment = assessments.find(a => a.assessment_version_id === chosen) ?? assessments[0];
  return !assessment ? <EmptyState title="No mock exam yet" description="Mock exams will appear here when questions are ready." /> : (
    <>
      {assessments.length > 1 ? <Group padded><label className="grid gap-1.5 font-semibold">Exam<NativeSelect value={assessment.assessment_version_id} onChange={e => setChosen(e.target.value)}>{assessments.map(a => <option key={a.assessment_version_id} value={a.assessment_version_id}>{a.title}</option>)}</NativeSelect></label></Group> : null}
      <MockSession key={assessment.assessment_version_id} assessment={assessment} />
    </>
  );
}

function MockSession({ assessment: a }: { assessment: CourseAssessment }) {
  const router = useRouter();
  const analytics = useAnalytics();
  const start = useStartAttempt();
  const [confirm, setConfirm] = useState(false);
  const count = Math.min(50, a.question_count);
  const duration = a.duration_seconds === null ? 3600 : Math.min(14400, Math.max(60, Math.ceil(a.duration_seconds / 60) * 60));
  const begin = () => start.mutate({ assessmentVersionId: a.assessment_version_id, questionCount: count, durationSeconds: duration }, {
    onSuccess: attempt => {
      analytics.track({ name: "attempt_started", assessment_kind: attempt.kind, attempt_id: attempt.attempt_id });
      router.push(`/attempts/${attempt.attempt_id}`);
    },
  });
  return (
    <>
      <Group title={a.title}>
        <dl className="stat-strip"><div><dt>questions</dt><dd>{count}</dd></div><div><dt>time limit</dt><dd>{formatDuration(duration)}</dd></div></dl>
        <p className="group-note pt-4">The timer keeps running if you leave. You see your score and corrections at the end. {ASSESSMENT_XP_COPY.mock}</p>
        <InlineError error={start.error} /><ActiveAttempt error={start.error} />
      </Group>
      {a.completed_attempts ? <Group title="Your attempts"><Row lead={<IconLead icon={Check} tone="green" />} title={pluralize(a.completed_attempts, "attempt")} sub="Best score" trail={a.best_percent != null ? <RowValue strong>{a.best_percent}%</RowValue> : null} /></Group> : null}
      <FooterBar>{a.active_attempt_id ? <Button asChild><Link href={`/attempts/${a.active_attempt_id}`}>Resume exam</Link></Button> : <Button onClick={() => setConfirm(true)}>Start mock exam</Button>}</FooterBar>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Start the timer?" description={`${pluralize(count, "question")} · ${formatDuration(duration)}. The timer starts now and keeps running if you leave.`} confirmLabel="Start exam" onConfirm={begin} loading={start.isPending}><InlineError error={start.error} /><ActiveAttempt error={start.error} /></ConfirmDialog>
    </>
  );
}

function CompactChallenges({ offeringId }: { offeringId: string }) {
  const [offset, setOffset] = useState(0);
  const query = useQuery({ queryKey: ["course-challenges", offeringId, offset], queryFn: () => challengeApi().list(offeringId, offset), staleTime: 60_000, refetchInterval: 30_000 });
  return (
    <Group title="From your lecturers" action={query.data?.teacher ? <Link href={`/lecturer/courses/${offeringId}/challenges/new`}>Create</Link> : undefined}>
      <Failure error={query.error} retry={() => void query.refetch()} />
      {query.isPending ? <p role="status" className="group-note">Loading challenges…</p> : null}
      {query.data?.items.length === 0 ? <p className="group-note">Challenges from your lecturers will appear here.</p> : null}
      <ul>{query.data?.items.map(c => (
        <li key={c.id}><Row
          href={`/challenges/${c.id}`}
          highlight={c.state === "active"}
          lead={<IconLead icon={Trophy} tone="pink" />}
          title={c.title}
          sub={`${pluralize(c.question_count, "question")}, ${c.duration_minutes} min${c.starts_at ? `, ${new Date(c.starts_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}`}
          trail={<RowValue strong>{c.state === "active" ? "Open now" : c.state === "finished" ? "Results" : "Details"}</RowValue>}
        /></li>
      ))}</ul>
      {offset > 0 || query.data?.items.length === 20 ? <div className="group-body pt-4"><Paging offset={offset} hasMore={query.data?.items.length === 20} change={setOffset} /></div> : null}
    </Group>
  );
}
