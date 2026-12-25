import type { ReactNode } from "react";
import { requireSession } from "@/lib/session";
import { StandaloneScreen } from "@/components/shell/screen-bar";
import { ServiceUnavailable } from "@/components/service-unavailable";

export default async function CourseQuizLayout({ children }: { children: ReactNode }) {
  const session = await requireSession("/course-quizzes/");
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
  const home = session.profile.roles.includes("lecturer") ? "/lecturer" : "/home";
  return <StandaloneScreen title="Class quiz" back={home}>{children}</StandaloneScreen>;
}
