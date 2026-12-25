import type { Metadata } from "next";
import { CourseFrame } from "@/components/public-course/course-frame";
import { CourseTile, Group, Row } from "@/components/ui/list";
import { publicCatalog } from "@/lib/public-courses/catalog";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Adeleke University course samples",
  description: "Free STA 111, STA 112, STA 121 and BIO 101 lessons and practice questions on Senns.",
  alternates: { canonical: `${SITE_URL}/courses` },
  robots: { index: true, follow: true },
};

export default function CoursesPage() {
  return (
    <CourseFrame title="Try a course" back="/home">
      <Group title="Adeleke University" note="Free lessons and practice questions. They are not past papers.">
        {publicCatalog.courses.map((course) => <Row key={course.slug} href={`/courses/${course.slug}`} lead={<CourseTile code={course.code} />} title={course.title} sub={course.code} />)}
      </Group>
    </CourseFrame>
  );
}
