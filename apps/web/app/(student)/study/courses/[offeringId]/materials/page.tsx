"use client";

import { Check, FileText } from "lucide-react";
import { use } from "react";
import { useCourseOverview } from "@semms/api/react";
import { MaterialUploadLink } from "@/components/materials/material-upload-link";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { courseMaterialOutline } from "@/lib/course-material-outline";

export default function CourseMaterialsPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = use(params);
  const overview = useCourseOverview(offeringId);
  const data = overview.data;
  const modules = courseMaterialOutline(data?.modules ?? []);
  const count = modules.reduce((total, module) => total + module.lessons.length, 0);

  return <Screen narrow>
    {data ? <ScreenBar title={`${data.course.code} material`} /> : null}
    <MaterialUploadLink offeringId={offeringId} />
    {overview.isPending ? <LoadingState label="Loading course material…" /> : null}
    {overview.isError ? <ErrorState error={overview.error} onRetry={() => void overview.refetch()} /> : null}
    {data && count === 0 ? <EmptyState title="No course material yet" description="Published lessons will appear here, organised by topic." /> : null}
    {modules.map((module, index) => module.lessons.length ? <Group key={module.id} title={`${index + 1}. ${module.title}`}>
      <ul>{module.lessons.map((lesson) => <li key={lesson.lesson_id}>
        <Row
          href={`/study/lessons/${lesson.lesson_id}`}
          lead={<IconLead icon={FileText} tone="blue" />}
          title={lesson.title}
          sub={["Lesson notes", lesson.estimated_minutes > 0 ? `${lesson.estimated_minutes} min` : null].filter(Boolean).join(", ")}
          trail={lesson.progress === 100 ? <Check className="text-success" size={20} strokeWidth={2.4} aria-label="Completed" /> : lesson.progress > 0 ? <RowValue strong>{lesson.progress}%</RowValue> : undefined}
        />
      </li>)}</ul>
    </Group> : null)}
  </Screen>;
}
