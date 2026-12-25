import type { LecturerOffering } from "@semms/core";
import { CourseTile, Group, Row } from "@/components/ui/list";
import { EmptyState } from "@/components/ui/states";
import { CreateQuizAction } from "./create-quiz-action";
import { LecturerPageHeader } from "./page-header";
import { LecturerQuizAttention } from "./lecturer-quiz-attention";
import { QuizAttentionBoundary } from "./quiz-attention-boundary";

export function LecturerDashboard({ courses }: {
  courses: LecturerOffering[];
}) {
  return (
    <div className="space-y-5">
      <LecturerPageHeader
        title="My courses"
        actions={courses.length ? <CreateQuizAction courses={courses} /> : undefined}
      />

      {courses.length ? (
        <Group title="This semester">
          {courses.map((course) => <Row key={course.id} href={`/lecturer/courses/${course.id}/content`} lead={<CourseTile code={course.code} />} title={course.title} sub={`${course.department}, ${course.semester}, ${course.period}`} />)}
        </Group>
      ) : (
        <EmptyState title="No teaching courses assigned yet" description="Your courses will appear here once an administrator assigns them to you." />
      )}

      <QuizAttentionBoundary>
        <LecturerQuizAttention courses={courses} />
      </QuizAttentionBoundary>
    </div>
  );
}
