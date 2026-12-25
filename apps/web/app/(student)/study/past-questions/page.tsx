"use client";

import { useQueries } from "@tanstack/react-query";
import Link from "next/link";
import { useHomeSummary, useSemmsApi } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, Row, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

/** Every course of the student that has past questions. The papers themselves are on the course page. */
export default function AllPastQuestionsPage() {
  const api = useSemmsApi();
  const summary = useHomeSummary();
  const courses = summary.data?.enrolled_courses ?? [];
  const lists = useQueries({
    queries: courses.map((course) => ({ queryKey: ["past-papers", course.offering_id], queryFn: () => api.listPastPapers(course.offering_id), staleTime: 30_000 })),
  });
  if (summary.isPending) return <LoadingState label="Loading past questions" />;
  if (summary.isError) return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  if (!courses.length) return <Screen narrow><EmptyState title="No courses yet" description="Choose your courses to see their past questions." action={<Button asChild><Link href="/onboarding/courses">Choose courses</Link></Button>} /></Screen>;
  if (lists.some((list) => list.isPending)) return <LoadingState label="Loading past questions" />;

  const failed = lists.filter((list) => list.isError);
  const retry = () => failed.forEach((list) => void list.refetch());
  if (failed.length === lists.length) return <ErrorState error={failed[0]!.error} title="Could not load past questions" onRetry={retry} />;
  const found = courses.map((course, index) => ({ course, papers: lists[index]?.data?.length ?? 0 })).filter(({ papers }) => papers);

  return <Screen narrow>
    {found.length ? <Group title="Your courses">
      {found.map(({ course, papers }) => <Row key={course.offering_id} href={`/study/courses/${course.offering_id}/past-questions`} lead={<CourseTile code={course.code} />} title={course.title} sub={`${course.code}, ${papers} ${papers === 1 ? "paper" : "papers"}`} />)}
    </Group> : null}
    {failed.length ? <Group padded><p role="status">Some courses could not be loaded.</p><Button variant="outline" onClick={retry}>Try again</Button></Group> : null}
    {!found.length && !failed.length ? <EmptyState title="No past questions yet" description="None of your courses has past questions yet. They will show here when they are added." /> : null}
  </Screen>;
}
