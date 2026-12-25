"use client";

import { useParams } from "next/navigation";
import { useCourseOverview } from "@semms/api/react";
import { CourseLightAssignments } from "@/components/lesson/course-light-assignments";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Screen } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";

export default function CourseAssignmentsPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const overview = useCourseOverview(offeringId);
  if (overview.isPending) return <LoadingState label="Loading assignments" variant="course" />;
  if (overview.isError || !overview.data) return <ErrorState error={overview.error} title="Could not load assignments" />;
  return <Screen narrow><ScreenBar title={`${overview.data.course.code} assignments`} /><CourseLightAssignments offeringId={offeringId} showEmptyState /></Screen>;
}
