"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const coursePages = [
  { page: "content", label: "Content" },
  { page: "quizzes", label: "Quizzes" },
  { page: "challenges", label: "Challenges" },
  { page: "assignments", label: "Assignments" },
  { page: "students", label: "Students" },
];

export function CourseNavigation({ offeringId }: { offeringId: string }) {
  const base = `/lecturer/courses/${offeringId}`;
  const pathname = usePathname();
  const section = pathname.slice(base.length).split("/")[1];

  return (
    <nav aria-label="Course sections" className="section-tabs">
      {coursePages.map(({ page, label }) => {
        const active = section === page;
        return (
          <Link
            key={page}
            href={`${base}/${page}`}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
