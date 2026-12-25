"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { newRequestKey, qk } from "@semms/api";
import { useHomeSummary, useSemmsApi, useTopicQuizOptions } from "@semms/api/react";
import { pluralize } from "@semms/core";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CourseTile, FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

type Course = { offering_id: string; code: string; title: string };

export default function SharedQuizzesPage() {
  const api = useSemmsApi();
  const summary = useHomeSummary();
  const list = useQuery({ queryKey: qk.sharedQuizzes(), queryFn: api.listMySharedQuizzes, staleTime: 15_000 });
  const [step, setStep] = useState<"list" | "course" | Course>("list");
  const courses = summary.data?.enrolled_courses ?? [];

  if (typeof step === "object") return <MakeQuiz course={step} back={() => setStep("course")} />;
  if (step === "course") return <Screen narrow>
    <ScreenBar title="New shared quiz" back={() => setStep("list")} />
    {courses.length ? <Group title="Which course?">{courses.map((course) => <Row key={course.offering_id} onClick={() => setStep(course)} lead={<CourseTile code={course.code} />} title={course.title} sub={course.code} />)}</Group>
      : <EmptyState title="No courses yet" action={<Button asChild><Link href="/onboarding/courses">Choose courses</Link></Button>} />}
  </Screen>;
  if (list.isPending) return <LoadingState label="Loading your shared quizzes" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  const items = list.data.items;
  return <Screen narrow>
    {items.length ? <Group title="Last 30 days">
      {items.map((quiz) => <Row key={quiz.id} href={`/study/shared-quizzes/${quiz.id}`} lead={<CourseTile code={quiz.course_code} />} title={quiz.title} sub={`${quiz.mine ? "You made this" : "From a friend"}, ${pluralize(quiz.entry_count, "person", "people")} so far`} trail={<RowValue strong>{quiz.my_score !== null ? `${quiz.my_score} of ${quiz.question_count}` : quiz.open ? "Start" : "Closed"}</RowValue>} />)}
    </Group> : <EmptyState title="Quiz your friends" description="Pick some topics, send the link, and everyone answers the same questions. You see each other's scores at the end." />}
    <FooterBar><Button onClick={() => setStep("course")}><Plus aria-hidden /> New shared quiz</Button></FooterBar>
  </Screen>;
}

function MakeQuiz({ course, back }: { course: Course; back: () => void }) {
  const api = useSemmsApi();
  const router = useRouter();
  const qc = useQueryClient();
  const options = useTopicQuizOptions(course.offering_id);
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState("10");
  const [title, setTitle] = useState(`${course.code} quiz`);
  // One key for one intent, so a repeated tap or a lost reply never makes two quizzes.
  const [requestKey, setRequestKey] = useState(newRequestKey);
  const create = useMutation({
    mutationFn: () => api.createSharedQuiz({ offeringId: course.offering_id, lessonIds: selected, questionCount: Number(count), title: title.trim(), requestKey }),
    onSuccess: (quiz) => {
      qc.setQueryData(qk.sharedQuiz(quiz.id), quiz);
      void qc.invalidateQueries({ queryKey: qk.sharedQuizzes() });
      router.push(`/study/shared-quizzes/${quiz.id}`);
    },
    onError: () => setRequestKey(newRequestKey()),
  });
  const topics = (options.data?.topics ?? []).filter((topic) => topic.question_count > 0);
  const pool = topics.filter((topic) => selected.includes(topic.lesson_id)).reduce((sum, topic) => sum + topic.question_count, 0);
  const max = Math.min(30, pool);
  const number = Number(count);
  const valid = selected.length > 0 && Number.isInteger(number) && number >= 3 && number <= max && title.trim().length > 0;
  return <Screen narrow>
    <ScreenBar title={`${course.code} shared quiz`} back={back} />
    <Group title="Choose topics" action={selected.length ? <button type="button" onClick={() => setSelected([])}>Clear</button> : undefined}>
      {options.isPending ? <p className="group-note" role="status">Loading topics…</p> : options.isError ? <ErrorState error={options.error} onRetry={() => void options.refetch()} />
        : topics.length ? topics.map((topic) => <label key={topic.lesson_id} className="row check-row">
          <span className="row-copy"><span className="row-title">{topic.title}</span><span className="row-sub">{pluralize(topic.question_count, "question")}</span></span>
          <input type="checkbox" className="check-box" checked={selected.includes(topic.lesson_id)} disabled={selected.length >= 30 && !selected.includes(topic.lesson_id)}
            onChange={(event) => setSelected(event.target.checked ? [...selected, topic.lesson_id] : selected.filter((id) => id !== topic.lesson_id))} />
        </label>) : <p className="group-note">This course has no questions to share yet.</p>}
    </Group>
    {topics.length ? <Group padded>
      <Field id="shared-title" label="Name"><Input maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
      <Field id="shared-count" label="Number of questions" hint={!pool ? "Pick a topic first." : max < 3 ? "These topics have too few questions. Add another." : `Choose 3 to ${max}.`}><Input type="number" inputMode="numeric" min={3} max={max || 30} value={count} onChange={(event) => setCount(event.target.value)} /></Field>
      <p className="text-ink-muted">The quiz stays open for 7 days. Everyone gets one try, and friends need a Senns account.</p>
      <InlineError error={create.error} />
    </Group> : null}
    <FooterBar><Button disabled={!valid} loading={create.isPending} onClick={() => create.mutate()}><UsersRound aria-hidden /> Make the quiz</Button></FooterBar>
  </Screen>;
}
