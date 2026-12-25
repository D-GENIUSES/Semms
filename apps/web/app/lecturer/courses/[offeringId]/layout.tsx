import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CourseNavigation } from "@/components/lecturer/course-navigation";
import { BackButton } from "@/components/shell/screen-bar";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { lecturerApi } from "@/lib/lecturer-api";
import { requireSession } from "@/lib/session";
import { getServerSupabase } from "@/lib/supabase/server";

export default async function LecturerCourseLayout({ params, children }: {
  params: Promise<{ offeringId: string }>;
  children: ReactNode;
}) {
  const { offeringId } = await params;
  const session = await requireSession(`/lecturer/courses/${offeringId}/content`);
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;

  const lecturer = session.profile.roles.includes("lecturer");
  const admin = session.profile.roles.includes("admin");
  if (!lecturer) {
    if (admin) return children;
    redirect("/lecturer/application");
  }

  let courses;
  try {
    courses = await lecturerApi(await getServerSupabase()).courses();
  } catch {
    if (admin) return children;
    return <ServiceUnavailable reference="SA-LECTURER-COURSES" message="Your course workspace could not be loaded. Please try again." />;
  }
  const course = courses.items.find(({ id }) => id === offeringId);
  if (!course) {
    if (admin) return children;
    notFound();
  }

  return (
    <div>
      <header className="workspace-course">
        <div className="workspace-heading">
          <BackButton href="/lecturer" label="My courses" />
          <div className="min-w-0">
            <h1>{course.title}</h1>
            <p>{course.code}, {course.department}, {course.semester}, {course.period}</p>
          </div>
        </div>
        <CourseNavigation offeringId={offeringId} />
      </header>
      {children}
    </div>
  );
}
