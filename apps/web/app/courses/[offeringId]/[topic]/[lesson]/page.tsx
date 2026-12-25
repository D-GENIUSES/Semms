import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonBlocks } from "@/components/lesson/blocks";
import { curatedVideosForLesson } from "@/components/lesson/curated-video-library";
import { ClipList } from "@/components/lesson/lesson-clips";
import { CourseFrame } from "@/components/public-course/course-frame";
import { Group } from "@/components/ui/list";
import { publicCatalog, publicLesson } from "@/lib/public-courses/catalog";
import { SITE_URL } from "@/lib/seo";
import { socialMetadata } from "@/lib/social-preview";
import type { LessonBlock } from "@semms/core";

export function generateStaticParams() {
  return publicCatalog.courses.flatMap((course) => course.topics.flatMap((topic) => topic.lessons.map((lesson) => ({
    offeringId: course.slug,
    topic: topic.slug,
    lesson: lesson.slug,
  }))));
}

export async function generateMetadata({ params }: { params: Promise<{ offeringId: string; topic: string; lesson: string }> }): Promise<Metadata> {
  const { offeringId, topic, lesson: lessonSlug } = await params;
  const found = publicLesson(offeringId, topic, lessonSlug);
  if (!found) return {};
  const title = `${found.course.code}: ${found.lesson.title}`;
  const description = found.lesson.objective;
  const path = `/courses/${found.course.slug}/${found.topic.slug}/${found.lesson.slug}`;
  return { title, description, alternates: { canonical: `${SITE_URL}${path}` }, robots: { index: true, follow: true }, ...socialMetadata(title, description, path) };
}

export default async function PublicLessonPage({ params }: { params: Promise<{ offeringId: string; topic: string; lesson: string }> }) {
  const { offeringId, topic, lesson: lessonSlug } = await params;
  const found = publicLesson(offeringId, topic, lessonSlug);
  if (!found) notFound();
  const videos = curatedVideosForLesson(found.lesson.title);
  return (
    <CourseFrame title={found.topic.title} back={`/courses/${found.course.slug}/${found.topic.slug}`}>
      <Group>
        <div className="course-intro"><p>{found.course.code}</p><h1>{found.lesson.title}</h1><p>{found.lesson.objective}</p></div>
        <div className="public-lesson">
          <LessonBlocks blocks={found.lesson.blocks as LessonBlock[]} source={{ kind: "catalog-checkpoint", course: found.course.slug, courseCode: found.course.code, topic: found.topic.slug, lesson: found.lesson.slug }} />
        </div>
      </Group>
      {videos.length ? <Group title="Video lessons"><ClipList videos={videos} /></Group> : null}
    </CourseFrame>
  );
}
