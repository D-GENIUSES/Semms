"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { isApiError, qk } from "@semms/api";
import { useHomeSummary, useSemmsApi } from "@semms/api/react";
import { AssignmentGroups } from "@/components/lesson/assignment-rows";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, Row, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

export default function AllAssignmentsPage() {
  const api = useSemmsApi();
  const summary = useHomeSummary();
  const list = useQuery({ queryKey: qk.assignments(), queryFn: api.listMyAssignments, staleTime: 30_000 });
  if (list.isPending) return <LoadingState label="Loading your assignments" />;
  if (list.isError) {
    if (!isApiError(list.error, "NOT_FOUND")) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
    // The combined list arrives with a database change. Until then each course keeps its own.
    return <Screen narrow><Group title="Your courses">{(summary.data?.enrolled_courses ?? []).map((course) => <Row key={course.offering_id} href={`/study/courses/${course.offering_id}/assignments`} lead={<CourseTile code={course.code} />} title={course.title} sub={course.code} />)}</Group></Screen>;
  }
  if (!list.data.items.length) return <Screen narrow><EmptyState title="No assignments yet" description="Work your lecturers set in any of your courses appears here." action={<Button asChild><Link href="/study">Back to Study</Link></Button>} /></Screen>;
  return <Screen narrow><AssignmentGroups items={list.data.items} /></Screen>;
}
