import type { ReactNode } from "react";
import { StandaloneScreen } from "@/components/shell/screen-bar";

export default async function CourseQuizzesLayout({ params, children }: { params: Promise<{ offeringId: string }>; children: ReactNode }) {
  const { offeringId } = await params;
  return <StandaloneScreen title="Class quizzes" back={`/study/courses/${offeringId}`}>{children}</StandaloneScreen>;
}
