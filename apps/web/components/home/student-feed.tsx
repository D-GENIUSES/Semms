"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { HomeSummary } from "@semms/api";
import { useMyAnnouncements } from "@semms/api/react";
import sampleCourses from "@/components/guest/featured-links.json";
import { FeedPage } from "@/components/feed/feed-page";
import { SennsMotion } from "@/components/senns-motion";
import { Button } from "@/components/ui/button";
import { Group, Row, Screen } from "@/components/ui/list";
import { Progress } from "@/components/ui/misc";
import { useMyFeed } from "@/lib/feed";
import { AnnouncementsFeed } from "./announcements-feed";
import { TodayPanel } from "./today-panel";

/** Home answers two questions: what do I study next, and what is on today. Everything else lives on Study, Play or Profile. */
export function StudentFeed({ summary, owner }: { summary?: HomeSummary; owner?: string }) {
  if (!summary) return <Screen narrow className="home-screen">
    <section className="welcome-hero">
      <SennsMotion name="look" className="size-28" />
      <h1>Lessons, past questions and quizzes for your courses</h1>
      <Button asChild block><Link href="/sign-up">Create account</Link></Button>
    </section>
    <Group title="Try a course first" action={<Link href="/courses">See all</Link>}>
      {sampleCourses.map((sample) => <Row key={sample.href} href={sample.href} title={sample.title} sub={sample.code} />)}
    </Group>
  </Screen>;

  return <SignedInHome summary={summary} owner={owner} />;
}

function SignedInHome({ summary, owner }: { summary: HomeSummary; owner?: string }) {
  const tab = useSearchParams().get("tab");
  // Closed, or not released yet: no tab.
  const feedOpen = useMyFeed().data?.open === true;
  const showFeed = tab === "feed" && feedOpen;
  const showNews = tab === "announcements";
  const unread = useMyAnnouncements().data?.announcements.filter((item) => !item.read_at).length ?? 0;
  return <Screen className="home-screen">
    <nav className="home-tabs" aria-label="Home">
      <Link href="/home" scroll={false} aria-current={showNews || showFeed ? undefined : "page"}>For you</Link>
      <Link href="/home?tab=announcements" scroll={false} aria-current={showNews ? "page" : undefined}>
        Announcements{unread ? <b aria-label={`${unread} unread`}>{unread > 9 ? "9+" : unread}</b> : null}
      </Link>
      {feedOpen ? <Link href="/home?tab=feed" scroll={false} aria-current={showFeed ? "page" : undefined}>Feed</Link> : null}
    </nav>
    {showFeed ? <FeedPage /> : showNews ? <AnnouncementsFeed /> : <>
      <ContinueCard summary={summary} />
      <TodayPanel summary={summary} owner={owner} />
    </>}
  </Screen>;
}

function ContinueCard({ summary }: { summary: HomeSummary }) {
  const [picked, setPicked] = useState<string | null>(null);
  const courses = summary.enrolled_courses;
  const resume = summary.continue_learning;
  const suggested = courses.find((item) => item.offering_id === resume?.offering_id) ?? courses.find((item) => item.lessons_completed < item.lessons_total) ?? courses[0];
  const course = courses.find((item) => item.offering_id === picked) ?? suggested;
  const lesson = resume && course?.offering_id === resume.offering_id ? resume : null;
  const isFirstDay = !picked && !courses.some((item) => item.lessons_completed > 0) && !lesson;

  if (!course) return <section className="home-continue">
    <div data-tour="course">
      <SennsMotion name="look" className="size-24" />
      <h2>Choose your courses</h2>
      <Button asChild block><Link href="/onboarding/courses">Browse courses</Link></Button>
    </div>
  </section>;

  const href = lesson ? `/study/lessons/${lesson.lesson_id}` : `/study/courses/${course.offering_id}`;
  const total = course.lessons_total;
  // The suggested course comes first, so the one on the card is always in view.
  const chips = suggested ? [suggested, ...courses.filter((item) => item !== suggested)] : courses;
  return <section className="home-study" data-tour="has-course">
    <h2 className="home-heading">{isFirstDay ? "Start studying" : "Continue studying"}</h2>
    {courses.length > 1 ? <div className="course-chips" role="group" aria-label="Choose a course">
      {chips.map((item) => <button key={item.offering_id} type="button" aria-pressed={item === course} aria-label={`${item.code}, ${item.title}`} onClick={() => setPicked(item.offering_id)}>{item.code}</button>)}
    </div> : null}
    <div className="home-continue" data-tour="course" data-tone="blue">
      <h3>{lesson?.title || course.title}</h3>
      <p>{lesson ? course.title : total ? `${total} ${total === 1 ? "lesson" : "lessons"}` : "Lessons coming soon"}</p>
      {total ? <div className="home-progress">
        <Progress label="Course progress" value={(course.lessons_completed / total) * 100} />
        <span>{course.lessons_completed} of {total}</span>
      </div> : null}
      <Button asChild block><Link href={href}>{lesson ? "Continue" : "Open course"}</Link></Button>
    </div>
  </section>;
}
