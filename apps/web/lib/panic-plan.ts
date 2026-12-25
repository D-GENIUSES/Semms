export type PanicTask = { id: string; title: string; sub: string; href?: string; kind: "mistakes" | "lesson" | "paper" | "quiz" | "cards" | "mock" | "rest" };
export type PanicGroup = { title: string; tasks: PanicTask[] };
type Lesson = { lesson_id: string; title: string; state?: string | null; estimated_minutes?: number | null };

/**
 * What to do with the hours left before one exam. Less time means fewer lessons and more practice:
 * weak spots first, then what is still unread, then past papers and a timed run.
 */
export function panicPlan({ base, hoursLeft, lessons, weak, mistakesDue, papers, mockId, hasQuestions }: {
  base: string;
  hoursLeft: number;
  lessons: Lesson[];
  weak: { lesson_id: string | null; title: string }[];
  mistakesDue: number;
  papers: { id: string; title: string; questionCount: number }[];
  mockId?: string | null;
  hasQuestions: boolean;
}): PanicGroup[] {
  const room = hoursLeft > 24 ? { weak: 4, unread: 6, papers: 3 } : hoursLeft > 8 ? { weak: 3, unread: 3, papers: 2 } : { weak: 2, unread: 0, papers: 1 };
  const weakLessons = weak.filter((topic) => topic.lesson_id && lessons.some((lesson) => lesson.lesson_id === topic.lesson_id)).slice(0, room.weak);
  const weakIds = new Set(weakLessons.map((topic) => topic.lesson_id));
  const unread = lessons.filter((lesson) => lesson.state !== "completed" && !weakIds.has(lesson.lesson_id)).slice(0, room.unread);
  const groups: PanicGroup[] = [
    {
      title: "First, your weak spots",
      tasks: [
        ...(mistakesDue ? [{ id: "mistakes", kind: "mistakes" as const, title: "Go through my mistakes", sub: `${mistakesDue} ${mistakesDue === 1 ? "question is" : "questions are"} ready`, href: "/study/mistakes" }] : []),
        ...weakLessons.map((topic) => ({ id: `lesson:${topic.lesson_id}`, kind: "lesson" as const, title: topic.title, sub: "Low score, so read it again", href: `/study/lessons/${topic.lesson_id}` })),
        ...(hasQuestions && !mistakesDue && !weakLessons.length ? [{ id: "check", kind: "quiz" as const, title: "Take a quiz on every topic", sub: "It shows you what to read first", href: `${base}/assessments` }] : []),
      ],
    },
    {
      title: "Then, what you haven't read",
      tasks: [
        ...unread.map((lesson) => ({ id: `lesson:${lesson.lesson_id}`, kind: "lesson" as const, title: lesson.title, sub: lesson.estimated_minutes ? `About ${lesson.estimated_minutes} min` : "Not finished yet", href: `/study/lessons/${lesson.lesson_id}` })),
        ...(lessons.length ? [{ id: "cards", kind: "cards" as const, title: "Run through the flashcards", sub: "Quick recall for the whole course", href: `${base}/flashcards` }] : []),
      ],
    },
    {
      title: "Last, practise like the real thing",
      tasks: [
        ...papers.slice(0, room.papers).map((paper) => ({ id: `paper:${paper.id}`, kind: "paper" as const, title: paper.title, sub: `Past paper, ${paper.questionCount} questions`, href: `${base}/past-questions/${paper.id}` })),
        ...(mockId ? [{ id: "mock", kind: "mock" as const, title: "Timed mock exam", sub: "No notes, full time", href: `${base}/assessments?tab=mock` }] : []),
        ...(hoursLeft > 8 ? [{ id: "rest", kind: "rest" as const, title: "Sleep before the exam", sub: "Stop reading at least 6 hours before you need to be up" }] : []),
      ],
    },
  ];
  return groups.filter((group) => group.tasks.length);
}
