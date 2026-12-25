"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Check, Gauge, Lock, RotateCcw, Swords, Trophy } from "lucide-react";
import { useLearningInsights, useStartTopicReview, useXpProgress } from "@semms/api/react";
import type { LearningTopicInsight, XpProgress } from "@semms/api";
import { formatDate, formatDateTime, formatXpDelta, XP_BADGES } from "@semms/core";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, IconLead, Row, RowValue } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

const activityNames: Record<string, string> = { lesson: "Lesson progress", review: "Topic review", practice: "Practice quiz", mock: "Mock exam", battle: "Quiz battle", signup: "Account created", correction: "XP adjustment" };

export function ProfileOverview() {
  const insights = useLearningInsights();
  const xp = useXpProgress();
  const [activityOpen, setActivityOpen] = useState(false);
  return <>
    {insights.isPending ? <LoadingState label="Loading your topics…" /> : insights.isError ? <ErrorState error={insights.error} onRetry={() => void insights.refetch()} /> : <>
      {insights.data.weaknesses.length ? <Group><Row href="/study/mistakes" lead={<IconLead icon={RotateCcw} tone="amber" />} title="My mistakes" sub={`${insights.data.weaknesses.length} ${insights.data.weaknesses.length === 1 ? "topic" : "topics"} to go over again`} /></Group> : null}
      {insights.data.strengths.length ? <Group title="Strong"><TopicRows topics={insights.data.strengths} /></Group> : null}
      {!insights.data.weaknesses.length && !insights.data.strengths.length ? <Group><Row lead={<IconLead icon={Gauge} tone="teal" />} title="No results yet" sub="Complete a few topic questions to see what to practise next." /></Group> : null}
    </>}
    {xp.isPending ? <LoadingState label="Loading activity…" /> : xp.isError ? <ErrorState error={xp.error} onRetry={() => void xp.refetch()} /> : <>
      <Group title="Last 7 days"><WeeklyActivity data={xp.data} /></Group>
      <Group title="Recent activity" action={xp.data.history.length > 5 ? <button type="button" onClick={() => setActivityOpen(open => !open)} aria-expanded={activityOpen}>{activityOpen ? "Show less" : "See all"}</button> : null}>
        <ActivityRows history={xp.data.history.slice(0, activityOpen ? 50 : 5)} />
      </Group>
      <ScheduledReviews reviews={xp.data.reviews} />
    </>}
  </>;
}

function TopicRows({ topics }: { topics: LearningTopicInsight[] }) {
  return topics.map(topic => <Row key={`${topic.lesson_id ?? topic.course_code}-${topic.title}`} href={topic.lesson_id ? `/study/lessons/${topic.lesson_id}` : "/home"} lead={<CourseTile code={topic.course_code} />} title={topic.title} sub={topic.course_code} trail={<RowValue strong>{topic.accuracy}%</RowValue>} />);
}

function ActivityRows({ history }: { history: XpProgress["history"] }) {
  if (!history.length) return <p className="group-note">Your learning activity will appear here.</p>;
  return history.map(item => <Row key={item.id}
    lead={item.activity === "battle" ? <IconLead icon={Swords} tone="pink" /> : item.activity === "lesson" ? <IconLead icon={BookOpen} tone="blue" /> : <IconLead icon={Check} tone="green" />}
    title={activityNames[item.activity] ?? "Learning activity"} sub={`${item.reason}, ${formatDate(item.date)}`} trail={<RowValue strong>{formatXpDelta(item.amount)}</RowValue>} />);
}

function WeeklyActivity({ data }: { data: XpProgress }) {
  const key = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  const today = new Date(data.server_time);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getTime() - (6 - i) * 86400000);
    return { date, xp: data.history.reduce((sum, award) => key(new Date(award.date)) === key(date) ? sum + Math.max(0, award.amount) : sum, 0) };
  });
  const max = Math.max(1, ...days.map(d => d.xp));
  return <div className="week-chart" role="img" aria-label={days.map(d => `${formatDate(d.date.toISOString())}: ${d.xp} XP`).join("; ")}>
    {days.map(d => <div key={d.date.toISOString()} aria-hidden>
      <small>{d.xp || ""}</small>
      <span style={{ height: `${Math.max(3, 88 * d.xp / max)}px` }} data-empty={d.xp === 0 || undefined} />
      <small>{new Intl.DateTimeFormat("en", { timeZone: "Africa/Lagos", weekday: "short" }).format(d.date)}</small>
    </div>)}
  </div>;
}

function ScheduledReviews({ reviews }: { reviews: XpProgress["reviews"] }) {
  const start = useStartTopicReview();
  const router = useRouter();
  return <Group title="Scheduled reviews" note={reviews.length ? undefined : "Score at least 80% on a topic check and we bring it back after 1, 7 and 30 days."}>
    {reviews.map(r => <Row key={`${r.lesson_id}-${r.stage}`} lead={<IconLead icon={r.completed ? Check : RotateCcw} tone={r.completed ? "green" : "amber"} />} title={r.title} sub={`Review ${r.stage}, ${r.completed ? "completed" : `due ${formatDateTime(r.due_at)}`}`}
      trail={r.available ? <Button size="sm" loading={start.isPending && start.variables?.lessonId === r.lesson_id && start.variables?.stage === r.stage} disabled={start.isPending} onClick={() => start.mutate({ lessonId: r.lesson_id, stage: r.stage }, { onSuccess: a => router.push(`/attempts/${a.attempt_id}`) })}>Start</Button> : null} />)}
    <InlineError error={start.error} />
  </Group>;
}

export function ProfileBadges() {
  const xp = useXpProgress();
  if (xp.isPending) return <LoadingState label="Loading badges…" lines={2} />;
  if (xp.isError) return <ErrorState error={xp.error} onRetry={() => void xp.refetch()} />;
  const earned = new Set(xp.data.badges.map(b => b.code));
  const entries = Object.entries(XP_BADGES);
  const got = entries.filter(([code]) => earned.has(code));
  const next = entries.filter(([code]) => !earned.has(code));
  return <>
    {got.length ? <Group title={`Earned (${got.length})`}>{got.map(([code, badge]) => <Row key={code} lead={<IconLead icon={Trophy} tone="amber" />} title={badge.title} sub={badge.description} />)}</Group>
      : <Group><EmptyState title="No badges yet" description="Complete a topic check to earn your first one." /></Group>}
    {next.length ? <Group title="Next">{next.map(([code, badge]) => <Row key={code} lead={<IconLead icon={Lock} />} title={badge.title} sub={badge.description} />)}</Group> : null}
  </>;
}
