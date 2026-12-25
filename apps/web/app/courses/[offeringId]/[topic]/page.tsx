import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { MathText } from "@/components/math/math-text";
import { CourseFrame } from "@/components/public-course/course-frame";
import { QuestionActions } from "@/components/question-actions";
import { TopicChecks } from "@/components/public-course/topic-checks";
import { Group, Row } from "@/components/ui/list";
import { publicCatalog, publicTopic, topicChecks } from "@/lib/public-courses/catalog";
import { SITE_URL } from "@/lib/seo";
import { socialMetadata } from "@/lib/social-preview";
import { catalogShareByQuestionKey } from "@/lib/shared-study-server";

export function generateStaticParams() {
  return publicCatalog.courses.flatMap((course) => course.topics.map((topic) => ({ offeringId: course.slug, topic: topic.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ offeringId: string; topic: string }> }): Promise<Metadata> {
  const { offeringId, topic: topicSlug } = await params;
  const found = publicTopic(offeringId, topicSlug);
  if (!found) return {};
  const title = `${found.course.code} ${found.topic.title}`;
  const description = found.topic.description;
  const path = `/courses/${found.course.slug}/${found.topic.slug}`;
  return { title, description, alternates: { canonical: `${SITE_URL}${path}` }, robots: { index: true, follow: true }, ...socialMetadata(title, description, path) };
}

export default async function PublicTopicPage({ params }: { params: Promise<{ offeringId: string; topic: string }> }) {
  const { offeringId, topic: topicSlug } = await params;
  const found = publicTopic(offeringId, topicSlug);
  if (!found) notFound();
  const { pre, post } = topicChecks(found.topic);
  const host = (await headers()).get("host");
  const origin = host ? `http://${host}` : SITE_URL;
  const listed = found.topic.questions.slice(0, 10);
  const [listedShares, checkShares] = await Promise.all([
    catalogShareByQuestionKey(listed, found.course.slug, found.topic.slug, origin),
    catalogShareByQuestionKey([...pre, ...post], found.course.slug, found.topic.slug, origin),
  ]);
  return (
    <CourseFrame title={found.course.code} back={`/courses/${found.course.slug}`}>
      <Group>
        <div className="course-intro"><h1>{found.topic.title}</h1><p>Practice questions, not past papers.</p></div>
      </Group>
      <Group title="Lessons">
        {found.topic.lessons.map((lesson) => <Row key={lesson.slug} href={`/courses/${found.course.slug}/${found.topic.slug}/${lesson.slug}`} title={lesson.title} />)}
      </Group>
      <TopicChecks courseSlug={found.course.slug} courseCode={found.course.code} topicKey={found.topic.slug} pre={pre} post={post} catalogShares={checkShares} lessonLinks={found.topic.lessons.map((lesson) => ({ title: lesson.title, href: `/courses/${found.course.slug}/${found.topic.slug}/${lesson.slug}` }))} />
      <Group title="Practice questions">
        {listed.map((question, index) => (
          <div key={question.logical_question_key} className="row question-row">
            <p className="row-copy"><MathText text={`${index + 1}. ${question.prompt}`} /></p>
            <QuestionActions
              source={{ kind: "catalog", course: found.course.slug, topic: found.topic.slug, key: question.logical_question_key }}
              link={listedShares[question.logical_question_key]?.link}
              report={{ targetType: "technical", reference: `${found.course.code} / ${found.topic.slug} / ${question.logical_question_key}` }}
            />
          </div>
        ))}
      </Group>
      <Group><Row href="/study/mistakes" title="My mistakes" sub="Topics and questions to go over again" /></Group>
    </CourseFrame>
  );
}
