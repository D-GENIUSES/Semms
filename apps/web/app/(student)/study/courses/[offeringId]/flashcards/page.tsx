"use client";

import { Layers } from "lucide-react";
import { useParams } from "next/navigation";
import { useCourseOverview, useLesson } from "@semms/api/react";
import { buildExamFlashcards } from "@/lib/lesson-exam-cards";
import { FlashcardDeck } from "@/components/lesson/flashcard-deck";
import { Group, IconLead, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { lessonCardText, type ExamFlashcard } from "@/lib/lesson-exam-cards";
import { splitFlashcardBack } from "@semms/core";

function LessonCards({ lessonId, title }: { lessonId: string; title: string }) {
  const lesson = useLesson(lessonId);
  if (lesson.isPending) return <div className="row"><IconLead icon={Layers} tone="blue" /><span className="row-copy"><span className="row-title">{title}</span></span><span className="row-value" role="status">Loading…</span></div>;
  if (lesson.isError || !lesson.data) return null;
  const savedCards = lesson.data.flashcards?.filter(card => card.front.trim() && card.back.trim()) ?? [];
  const cards: ExamFlashcard[] = savedCards.length
    ? savedCards.flatMap((card, index) => splitFlashcardBack(card.back).map((back, part) => ({ id: `${lessonId}-saved-${index}-${part}`, front: lessonCardText(card.front), back, tag: "section" as const })))
    : buildExamFlashcards(lesson.data);
  if (!cards.length) return null;
  return <details className="flashcard-lesson"><summary><IconLead icon={Layers} tone="blue" /><span className="row-copy"><span className="row-title">{title}</span><span className="row-sub">{cards.length} {cards.length === 1 ? "card" : "cards"}</span></span><RowValue strong>Study</RowValue></summary><FlashcardDeck cards={cards}/></details>;
}

export default function CourseFlashcardsPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const overview = useCourseOverview(offeringId);
  if (overview.isPending) return <LoadingState label="Loading course flashcards" variant="course"/>;
  if (overview.isError || !overview.data) return <ErrorState error={overview.error} title="Could not load course flashcards"/>;
  const modules = overview.data.modules;
  const lessonCount = modules.reduce((total, module) => total + module.lessons.length, 0);
  return <Screen narrow>
    {lessonCount
      ? modules.map((module, index) => <Group key={module.id} title={`${index + 1}. ${module.title}`}>{module.lessons.map((lesson) => <LessonCards key={lesson.lesson_id} lessonId={lesson.lesson_id} title={lesson.title} />)}</Group>)
      : <EmptyState title="No lessons yet" description="Flashcards will appear when course lessons are published." />}
  </Screen>;
}
