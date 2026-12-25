import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseFrame } from "@/components/public-course/course-frame";
import { Button } from "@/components/ui/button";
import { Group, Row } from "@/components/ui/list";
import { publicCatalog, publicCourse } from "@/lib/public-courses/catalog";
import { SITE_URL } from "@/lib/seo";
import { socialMetadata } from "@/lib/social-preview";

export function generateStaticParams() {
  return publicCatalog.courses.map((course) => ({ offeringId: course.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ offeringId: string }> }): Promise<Metadata> {
  const { offeringId } = await params;
  const course = publicCourse(offeringId);
  if (!course) return {};
  const title = `${course.code} ${course.title}`;
  return {
    title,
    description: course.description,
    alternates: { canonical: `${SITE_URL}/courses/${course.slug}` },
    robots: { index: true, follow: true },
    ...socialMetadata(title, course.description, `/courses/${course.slug}`),
  };
}

export default async function PublicCoursePage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const course = publicCourse(offeringId);
  if (!course) notFound();
  return (
    <CourseFrame title={course.code} back="/courses">
      <Group>
        <div className="course-intro">
          <h1>{course.title}</h1>
          <p>{course.description}</p>
          <Button asChild block><Link href="/sign-up">Create account to save progress</Link></Button>
        </div>
      </Group>
      <Group title="Topics">
        {course.topics.map((topic) => <Row key={topic.slug} href={`/courses/${course.slug}/${topic.slug}`} title={topic.title} sub={`${topic.lessons.length} lessons, ${topic.questions.length} practice questions`} />)}
      </Group>
    </CourseFrame>
  );
}
