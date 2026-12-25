"use client";

import { AlarmClock, BookOpen, Check, Clock3, FileText, Layers, ListChecks, Moon, RotateCcw, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCourseOverview, useHomeSummary, useLearningInsights, useMyMistakes, usePastPapers } from "@semms/api/react";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { CourseTile, FooterBar, Group, IconLead, Row, RowValue, Screen, type Tone } from "@/components/ui/list";
import { Progress } from "@/components/ui/misc";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { type PanicTask, panicPlan } from "@/lib/panic-plan";
import { useStudentItems } from "@/lib/student-items";

type ExamPlan = { examAt: string; started: string; done: string[] };
type Course = { offering_id: string; code: string; title: string };
const HOUR = 3_600_000;
const icons: Record<PanicTask["kind"], [LucideIcon, Tone]> = {
  mistakes: [RotateCcw, "amber"], lesson: [BookOpen, "blue"], paper: [FileText, "blue"], quiz: [ListChecks, "green"], cards: [Layers, "teal"], mock: [Clock3, "amber"], rest: [Moon, "grey"],
};

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(timer); }, []);
  return now;
}

function timeLeft(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
}

export default function PanicModePage() {
  const summary = useHomeSummary();
  const plans = useStudentItems<ExamPlan>("exam_plan");
  const now = useNow();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  if (summary.isPending || !plans.ready) return <LoadingState label="Loading your plan" />;
  if (summary.isError) return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  const courses = summary.data.enrolled_courses;
  if (!courses.length) return <Screen narrow><EmptyState title="No courses yet" description="Choose your courses first." action={<Button asChild><Link href="/onboarding/courses">Choose courses</Link></Button>} /></Screen>;
  // A plan goes away by itself a few hours after the exam.
  const active = plans.items.flatMap((item) => {
    const course = courses.find((entry) => entry.offering_id === item.id);
    return course && Date.parse(item.data.examAt) > now - 3 * HOUR ? [{ course, plan: item.data }] : [];
  }).sort((a, b) => a.plan.examAt.localeCompare(b.plan.examAt));
  const chosen = active.find(({ course }) => course.offering_id === open) ?? (active.length === 1 && !adding ? active[0] : undefined);

  if (chosen) return <Plan key={chosen.course.offering_id} {...chosen} now={now} back={active.length > 1 ? () => setOpen(null) : undefined}
    onChange={(plan) => plans.save(chosen.course.offering_id, plan)} onEnd={() => { plans.remove(chosen.course.offering_id); setOpen(null); }} onAdd={() => { setOpen(null); setAdding(true); }} />;
  return <Screen narrow>
    {active.length && !adding ? <Group title="Your exams" action={<button type="button" onClick={() => setAdding(true)}>Add</button>}>
      {active.map(({ course, plan }) => <Row key={course.offering_id} onClick={() => setOpen(course.offering_id)} lead={<CourseTile code={course.code} />} title={course.title} sub={new Date(plan.examAt).toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" })} trail={<RowValue strong>{timeLeft(Date.parse(plan.examAt) - now)}</RowValue>} />)}
    </Group> : <Setup courses={courses.filter((course) => !active.some((item) => item.course.offering_id === course.offering_id))} now={now}
      onCancel={active.length ? () => setAdding(false) : undefined}
      onStart={(id, examAt) => { plans.save(id, { examAt, started: new Date().toISOString(), done: [] }); setAdding(false); setOpen(id); }} />}
  </Screen>;
}

function Setup({ courses, now, onStart, onCancel }: { courses: Course[]; now: number; onStart: (offeringId: string, examAt: string) => void; onCancel?: () => void }) {
  const [offeringId, setOfferingId] = useState(courses[0]?.offering_id ?? "");
  const [when, setWhen] = useState("");
  const [error, setError] = useState("");
  return <form className="contents" onSubmit={(event) => {
    event.preventDefault();
    const exam = new Date(when);
    const gap = exam.getTime() - now;
    if (!Number.isFinite(gap) || gap < 30 * 60_000) { setError("Choose a time at least 30 minutes from now."); return; }
    if (gap > 48 * HOUR) { setError("That is more than 48 hours away. Add it as a countdown on Home and come back when it is closer."); return; }
    onStart(offeringId, exam.toISOString());
  }}>
    <Group padded>
      <div className="stage-icon self-center" data-tone="red"><AlarmClock size={38} strokeWidth={1.8} aria-hidden /></div>
      <h2 className="text-center text-xl font-bold">Exam in the next 48 hours?</h2>
      <p className="text-center text-ink-muted">Tell us which one and when. You get a short plan for the time you have left, built from your own results.</p>
      <Field id="panic-course" label="Course"><NativeSelect value={offeringId} onChange={(event) => setOfferingId(event.target.value)}>{courses.map((course) => <option key={course.offering_id} value={course.offering_id}>{course.code}, {course.title}</option>)}</NativeSelect></Field>
      <Field id="panic-when" label="When is the exam?" error={error || undefined}><Input type="datetime-local" required value={when} onChange={(event) => { setError(""); setWhen(event.target.value); }} /></Field>
    </Group>
    <FooterBar>
      {onCancel ? <Button variant="outline" onClick={onCancel}>Cancel</Button> : null}
      <Button type="submit" disabled={!offeringId || !when}>Make my plan</Button>
    </FooterBar>
  </form>;
}

function Plan({ course, plan, now, back, onChange, onEnd, onAdd }: { course: Course; plan: ExamPlan; now: number; back?: () => void; onChange: (plan: ExamPlan) => void; onEnd: () => void; onAdd: () => void }) {
  const overview = useCourseOverview(course.offering_id);
  const papers = usePastPapers(course.offering_id);
  const insights = useLearningInsights();
  const mistakes = useMyMistakes();
  const [ending, setEnding] = useState(false);
  const left = Date.parse(plan.examAt) - now;
  if (overview.isPending || papers.isPending || insights.isPending || mistakes.isPending) return <LoadingState label="Making your plan" />;
  if (overview.isError) return <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />;
  // The size of the plan is fixed when it is made, so tasks do not disappear as the hours pass.
  const groups = panicPlan({
    base: `/study/courses/${course.offering_id}`,
    hoursLeft: (Date.parse(plan.examAt) - Date.parse(plan.started)) / HOUR,
    lessons: overview.data.modules.flatMap((module) => module.lessons).map((lesson) => plan.done.includes(`lesson:${lesson.lesson_id}`) ? { ...lesson, state: "not_started" } : lesson),
    weak: (insights.data?.weaknesses ?? []).filter((topic) => topic.course_code === course.code),
    mistakesDue: (mistakes.data?.due ?? []).filter((item) => item.course_code === course.code).length,
    papers: papers.data ?? [],
    mockId: overview.data.assessments.find((item) => item.kind === "mock")?.assessment_version_id,
    hasQuestions: overview.data.assessments.length > 0,
  });
  const tasks = groups.flatMap((group) => group.tasks);
  const done = tasks.filter((task) => plan.done.includes(task.id)).length;
  const tick = (id: string) => onChange({ ...plan, done: plan.done.includes(id) ? plan.done.filter((item) => item !== id) : [...plan.done, id] });
  return <Screen narrow>
    <ScreenBar title={`${course.code} exam plan`} back={back} />
    <Group padded>
      <div className="flex items-end justify-between gap-3">
        <p><strong className="block text-3xl font-bold tabular-nums">{left > 0 ? timeLeft(left) : "Good luck!"}</strong><span className="text-ink-muted">{left > 0 ? "until your exam" : "Your exam time has come."}</span></p>
        <RowValue>{new Date(plan.examAt).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</RowValue>
      </div>
      {tasks.length ? <Progress value={Math.round((done / tasks.length) * 100)} label={`${done} of ${tasks.length} done`} tone={done === tasks.length ? "success" : "brand"} /> : null}
    </Group>
    {groups.map((group) => <Group key={group.title} title={group.title}>
      {group.tasks.map((task) => {
        const [Icon, tone] = icons[task.kind];
        const ticked = plan.done.includes(task.id);
        return <div key={task.id} className="planner-row">
          <button type="button" className="tick-button" aria-pressed={ticked} aria-label={`${task.title}: ${ticked ? "done" : "mark as done"}`} onClick={() => tick(task.id)}><Check size={16} strokeWidth={2.6} aria-hidden /></button>
          <Row href={task.href} lead={<IconLead icon={Icon} tone={tone} />} title={task.title} sub={task.sub} />
        </div>;
      })}
    </Group>)}
    {tasks.length ? null : <Group padded><p className="text-ink-muted">Senns has no lessons, questions or past papers for this course yet. Use your own notes, and check the course page for material.</p></Group>}
    <FooterBar>
      <Button variant="outline" onClick={() => setEnding(true)}>End plan</Button>
      <Button variant="outline" onClick={onAdd}>Add another exam</Button>
    </FooterBar>
    <ConfirmDialog open={ending} onOpenChange={setEnding} title="End this plan?" description="Your ticks for this exam are removed. Your results and lessons are not touched." confirmLabel="End plan" onConfirm={() => { setEnding(false); onEnd(); }} />
  </Screen>;
}
