"use client";

import { AlarmClock, BookOpenCheck, Calculator, CalendarDays, ChevronRight, ClipboardCheck, ClipboardList, FileText, RotateCcw, UsersRound } from "lucide-react";
import Link from "next/link";
import { useHomeSummary, useMyMistakes, useProfile } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, MiniProgress, Screen } from "@/components/ui/list";
import { IntentLink } from "@/components/ui/intent-link";
import { ErrorState, LoadingState } from "@/components/ui/states";

const tools = [
  { href: "/study/tests", label: "Tests", icon: ClipboardList, tone: "blue" },
  { href: "/study/past-questions", label: "Past questions", icon: FileText, tone: "green" },
  { href: "/study/mistakes", label: "My mistakes", icon: RotateCcw, tone: "pink" },
  { href: "/study/shared-quizzes", label: "Shared quizzes", icon: UsersRound, tone: "teal" },
  { href: "/study/panic", label: "Panic mode", icon: AlarmClock, tone: "amber" },
  { href: "/timetable", label: "Timetable", icon: CalendarDays, tone: "teal" },
  { href: "/study/assignments", label: "Assignments", icon: ClipboardCheck, tone: "amber" },
  { href: "/classrooms", label: "Classrooms", icon: BookOpenCheck, tone: "blue" },
  { href: "/study/cgpa", label: "CGPA calculator", icon: Calculator, tone: "green" },
] as const;

/** Study tools, then the course list. What to do today lives on Home. */
export default function StudyIndexPage() {
  const summary = useHomeSummary();
  const academic = useProfile().data?.academic;
  const due = useMyMistakes().data?.due_count ?? 0;

  if (summary.isPending) return <LoadingState label="Loading your courses" variant="course" />;
  if (summary.isError) return <ErrorState error={summary.error} title="Could not load your study page" />;

  const courses = summary.data.enrolled_courses;
  return (
    <Screen className="study-screen">
      <Group title="Study tools" className="study-tools">
        <nav aria-label="Study tools">
          {tools.map(({ href, label, icon: Icon, tone }) => <Link key={href} href={href}>
            <span className="tool-icon" data-tone={tone}><Icon size={22} strokeWidth={1.8} aria-hidden /></span>
            <span>{label}</span>
            {href === "/study/mistakes" && due ? <b aria-label={`${due} ready`}>{due > 99 ? "99+" : due}</b> : null}
          </Link>)}
        </nav>
      </Group>
      <Group title="Your courses" action={<Link href="/onboarding/courses">Edit</Link>} note={academic ? `${academic.level.label}, ${academic.semester.label}` : undefined} className="study-courses">
        {courses.length ? <ul>
          {courses.map((course) => <li key={course.offering_id}>
            <IntentLink href={`/study/courses/${course.offering_id}`} className="row course-line">
              <CourseTile code={course.code} />
              <span className="row-copy">
                <span className="row-title"><span className="sr-only">{course.code}, </span>{course.title}</span>
                <span className="row-sub">{course.lessons_total ? `${course.lessons_total} ${course.lessons_total === 1 ? "lesson" : "lessons"}` : "Lessons coming soon"}</span>
              </span>
              {course.lessons_total && course.lessons_completed ? <MiniProgress label={course.code} value={course.lessons_completed} max={course.lessons_total} /> : null}
              <ChevronRight className="row-chevron" size={18} aria-hidden />
            </IntentLink>
          </li>)}
        </ul> : <div className="group-body"><p className="text-ink-muted">No courses selected yet.</p><Button asChild><Link href="/onboarding/courses">Choose courses</Link></Button></div>}
      </Group>
    </Screen>
  );
}
