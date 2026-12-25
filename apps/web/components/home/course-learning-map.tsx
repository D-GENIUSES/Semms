"use client";

import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import type { CourseModule, CourseOverview } from "@semms/api";
import { Button } from "@/components/ui/button";
import { Row, RowValue } from "@/components/ui/list";
import { Progress } from "@/components/ui/misc";
import { EmptyState, LoadingState } from "@/components/ui/states";

/** Lessons of one topic: done ones ticked, the next one highlighted. */
export function ModuleLessons({ module, continueLessonId, preview = false }: { module: CourseModule; continueLessonId: string | null; preview?: boolean }) {
  return <ol>
    {module.lessons.map((lesson, index) => {
      const isNext = !preview && continueLessonId === lesson.lesson_id;
      const done = !preview && lesson.state === "completed";
      return <li key={lesson.lesson_id}>
        <Row
          href={preview ? undefined : `/study/lessons/${lesson.lesson_id}`}
          highlight={isNext}
          lead={<span className="step-mark" data-state={preview ? undefined : lesson.state} aria-hidden>{done ? <Check size={16} strokeWidth={3} /> : index + 1}</span>}
          title={<>{lesson.title}{done ? <span className="sr-only">, done</span> : null}</>}
          trail={preview ? null : isNext ? <RowValue strong>Continue</RowValue> : <RowValue>{lesson.estimated_minutes} min</RowValue>}
        />
      </li>;
    })}
  </ol>;
}

export function CourseLearningMap({
  overview,
  continueLessonId,
  loading,
  preview = false,
}: {
  overview: Pick<CourseOverview, "offering_id" | "progress" | "modules"> | null;
  continueLessonId: string | null;
  loading?: boolean;
  preview?: boolean;
  showProgressSummary?: boolean;
}) {
  if (loading) return <LoadingState variant="course" label="Loading course map…" lines={5} />;
  if (!overview) return null;

  const { progress, modules } = overview;
  if (progress.lessons_total === 0 || modules.length === 0) {
    return (
      <EmptyState
        title="Content coming soon"
        description="Published lessons for this course will appear here when they are ready."
        action={<Button asChild variant="outline" size="sm"><Link href={`/study/courses/${overview.offering_id}`}>Course details</Link></Button>}
      />
    );
  }

  return <>
    {modules.map((module, index) => {
      const done = module.lessons.filter((lesson) => lesson.state === "completed").length;
      const percent = module.lessons.length ? (done / module.lessons.length) * 100 : 0;
      const isCurrent = module.lessons.some((lesson) => lesson.lesson_id === continueLessonId);
      return (
        <details key={module.id} className="group-box topic-group" open={preview || isCurrent || modules.length === 1}>
          <summary>
            <span className="row-copy">
              <span className="row-title">{index + 1}. {module.title}</span>
              {preview ? null : <><span className="row-sub">{done} of {module.lessons.length} lessons done</span><Progress label={`${module.title} progress`} value={percent} tone={percent >= 100 ? "success" : "brand"} className="mt-2.5" /></>}
            </span>
            <ChevronDown className="topic-chevron" size={20} aria-hidden />
          </summary>
          <ModuleLessons module={module} continueLessonId={continueLessonId} preview={preview} />
        </details>
      );
    })}
  </>;
}
