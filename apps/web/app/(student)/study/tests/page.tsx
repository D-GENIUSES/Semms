"use client";

import { useQueries } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { qk } from "@semms/api";
import { useHomeSummary, useSemmsApi } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

const time = (value: string | null) => value ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

export default function AllTestsPage() {
  const api = useSemmsApi();
  const summary = useHomeSummary();
  const courses = summary.data?.enrolled_courses ?? [];
  const lists = useQueries({
    queries: courses.map((course) => ({ queryKey: [...qk.classQuizzes(), course.offering_id, 0], queryFn: () => api.listCourseQuizzes(course.offering_id, 0), staleTime: 30_000 })),
  });
  if (summary.isPending) return <LoadingState label="Loading your tests" />;
  if (summary.isError) return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  if (!courses.length) return <Screen narrow><EmptyState title="No courses yet" description="Choose your courses to see their tests and quizzes." action={<Button asChild><Link href="/onboarding/courses">Choose courses</Link></Button>} /></Screen>;

  // Two of your courses can be the same class, so a quiz is listed once.
  const quizzes = [...new Map(lists.flatMap((list, index) => (list.data?.items ?? [])
    .filter((quiz) => quiz.state === "open" || quiz.state === "upcoming")
    .map((quiz) => [quiz.id, { ...quiz, code: courses[index]!.code }] as const))).values()]
    .sort((a, b) => (a.state === b.state ? (a.closes_at ?? "").localeCompare(b.closes_at ?? "") : a.state === "open" ? -1 : 1));
  return <Screen narrow>
    {quizzes.length ? <Group title="From your lecturers">
      {quizzes.map((quiz) => <Row key={quiz.id} href={`/course-quizzes/${quiz.id}`} highlight={quiz.state === "open"} lead={<IconLead icon={ClipboardList} tone="green" />} title={quiz.title} sub={`${quiz.code}, ${quiz.state === "open" ? `closes ${time(quiz.closes_at)}` : `opens ${time(quiz.opens_at)}`}`} trail={<RowValue strong>{quiz.state === "open" ? "Open" : "Soon"}</RowValue>} />)}
    </Group> : null}
    <Group title="Your courses" note="Topic quizzes, mock exams, challenges and class quizzes.">
      {courses.map((course) => <Row key={course.offering_id} href={`/study/courses/${course.offering_id}/assessments`} lead={<CourseTile code={course.code} />} title={course.title} sub={course.code} />)}
    </Group>
  </Screen>;
}
