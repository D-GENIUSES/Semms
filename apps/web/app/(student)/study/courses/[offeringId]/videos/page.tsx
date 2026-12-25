"use client";

import { ChevronDown, ChevronRight, Play } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useCourseOverview, useLesson } from "@semms/api/react";
import { curatedVideosForLesson } from "@/components/lesson/curated-video-library";
import { LessonClips } from "@/components/lesson/lesson-clips";
import { Group, IconLead, Row, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

/** Loads one lesson's videos, only after it is opened. */
function LessonVideos({ id }: { id: string }) {
  const lesson = useLesson(id);
  if (lesson.isError) return <ErrorState error={lesson.error} onRetry={() => void lesson.refetch()} />;
  if (!lesson.data) return <LoadingState label="Loading videos" />;
  return <LessonClips lesson={lesson.data} embedded />;
}

export default function CourseVideosPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const overview = useCourseOverview(offeringId);
  const [open, setOpen] = useState<string | null>(null);
  if (overview.isPending) return <LoadingState label="Loading course videos" variant="course" />;
  if (overview.isError || !overview.data) return <ErrorState error={overview.error} title="Could not load course videos" />;
  const modules = overview.data.modules.filter((module) => module.lessons.length);
  return <Screen narrow>
    {modules.length
      ? modules.map((module) => <Group key={module.id} title={module.title}>
        {module.lessons.map((lesson) => {
          const count = curatedVideosForLesson(lesson.title).length;
          const isOpen = open === lesson.lesson_id;
          return <div key={lesson.lesson_id}>
            <Row onClick={() => setOpen(isOpen ? null : lesson.lesson_id)} label={`${lesson.title}: ${isOpen ? "hide" : "show"} videos`} lead={<IconLead icon={Play} tone={count ? "blue" : "grey"} />} title={lesson.title} sub={count ? `${count} ${count === 1 ? "video" : "videos"}` : undefined} trail={isOpen ? <ChevronDown size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />} />
            {isOpen ? <LessonVideos id={lesson.lesson_id} /> : null}
          </div>;
        })}
      </Group>)
      : <EmptyState title="No course videos yet" description="Reviewed videos attached to course lessons will appear here." />}
  </Screen>;
}
