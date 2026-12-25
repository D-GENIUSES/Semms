"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState } from "react";
import { isApiError, qk, type MistakeCheckResult, type MistakeQuestion, type MyMistakes } from "@semms/api";
import { useCheckMyMistake, useLearningInsights, useMyMistakes } from "@semms/api/react";
import { pluralize } from "@semms/core";
import { AnswerFeedback } from "@/components/attempt/answer-feedback";
import { QuestionLegend } from "@/components/attempt/question-legend";
import { QuestionOptions } from "@/components/attempt/question-options";
import { MathText } from "@/components/math/math-text";
import { StageProgress } from "@/components/shell/focus-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CourseTile, FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export default function MyMistakesPage() {
  const mistakes = useMyMistakes();
  const qc = useQueryClient();
  // The round keeps its own questions, so refreshing the list never changes the one on screen.
  const [round, setRound] = useState<MistakeQuestion[] | null>(null);
  const [score, setScore] = useState<{ right: number; total: number } | null>(null);

  if (round) {
    return <MistakeRound questions={round} onDone={(right, total) => {
      setRound(null);
      setScore(total ? { right, total } : null);
      void qc.invalidateQueries({ queryKey: qk.mistakes() });
    }} />;
  }
  if (mistakes.isPending || (score && mistakes.isFetching)) return <LoadingState label="Loading your mistakes" />;
  if (mistakes.isError) {
    return isApiError(mistakes.error, "NOT_FOUND")
      ? <Screen narrow><EmptyState title="Not ready yet" description="My mistakes will open here soon." action={<Button asChild><Link href="/study">Back to Study</Link></Button>} /></Screen>
      : <ErrorState error={mistakes.error} onRetry={() => void mistakes.refetch()} />;
  }
  const { due, due_count: dueCount, waiting, waiting_count: waitingCount } = mistakes.data;
  if (!dueCount && !waitingCount && !score) {
    return <Screen narrow>
      <EmptyState title="No mistakes to go over" description="When you miss a question in a quiz, mock exam, past paper or battle, it comes back here a few days later." action={<Button asChild><Link href="/study">Back to Study</Link></Button>} />
      <TopicsToRead topics={[]} />
    </Screen>;
  }
  return <Screen narrow>
    {score ? <Group title={`You got ${score.right} of ${score.total} right`} padded>
      <p className="text-ink-muted" role="status">Anything you missed comes back in 3 days. Anything you got right comes back once more after a week, then it is done.</p>
    </Group> : null}
    {dueCount ? <Group title="Ready to try again" note={dueCount > due.length ? `The first ${due.length} of ${dueCount}. The rest come after these.` : undefined}>
      {due.map(question => <Row key={question.question_version_id} lead={<CourseTile code={question.course_code} />} title={<MathText text={question.prompt} />} sub={question.topic} />)}
    </Group> : null}
    {waitingCount ? <Group title="Coming back later" note={waitingCount > waiting.length ? `The next ${waiting.length} of ${waitingCount}.` : undefined}>
      {waiting.map(question => <Row key={question.question_version_id} lead={<CourseTile code={question.course_code} />} title={<MathText text={question.prompt} />} sub={question.topic} trail={<RowValue>{backIn(question.due_at)}</RowValue>} />)}
    </Group> : null}
    <TopicsToRead topics={mistakes.data.topics ?? []} />
    {dueCount ? <FooterBar><Button onClick={() => { setScore(null); setRound(due); }}>Try {pluralize(due.length, "question")}</Button></FooterBar> : null}
  </Screen>;
}

type SampleTopic = { course_code: string; topic_key: string; topic_title: string; pre_score: number | null; pre_total: number | null; post_score: number | null; post_total: number | null };

/** One list of weak topics: where the mistakes are, low quiz scores and low checks on the sample courses. */
function TopicsToRead({ topics }: { topics: NonNullable<MyMistakes["topics"]> }) {
  const insights = useLearningInsights();
  const samples = useQuery({
    queryKey: ["my-topic-gaps"],
    queryFn: async () => {
      const { data, error } = await getBrowserSupabase().rpc("get_my_topic_gap_report_v1");
      if (error) throw error;
      return (data as { topics: SampleTopic[] }).topics;
    },
  });
  const rows = new Map<string, { code: string; title: string; href?: string; sub: string }>();
  for (const topic of topics) rows.set(topic.lesson_id ?? topic.course_code + topic.topic, { code: topic.course_code, title: topic.topic, href: topic.lesson_id ? `/study/lessons/${topic.lesson_id}` : undefined, sub: `${pluralize(topic.count, "question")} missed` });
  for (const topic of insights.data?.weaknesses ?? []) {
    const key = topic.lesson_id ?? topic.course_code + topic.title;
    const sub = `${topic.correct} of ${topic.answered} right`;
    const known = rows.get(key);
    rows.set(key, known ? { ...known, sub: `${known.sub}, ${sub}` } : { code: topic.course_code, title: topic.title, href: topic.lesson_id ? `/study/lessons/${topic.lesson_id}` : undefined, sub });
  }
  for (const topic of samples.data ?? []) {
    const score = topic.post_score ?? topic.pre_score;
    const total = topic.post_score != null ? topic.post_total : topic.pre_total;
    if (score != null && total && score / total < 0.7) rows.set(`${topic.course_code}-${topic.topic_key}`, { code: topic.course_code, title: topic.topic_title, sub: `${score} of ${total} right in the topic check` });
  }
  if (!rows.size) return null;
  return <Group title="Topics to go over again">
    {[...rows].map(([key, { code, title, href, sub }]) => <Row key={key} href={href} lead={<CourseTile code={code} />} title={title} sub={sub} />)}
  </Group>;
}

function backIn(date: string) {
  const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
  return days <= 1 ? "Within a day" : `In ${days} days`;
}

function MistakeRound({ questions, onDone }: { questions: MistakeQuestion[]; onDone: (right: number, total: number) => void }) {
  const check = useCheckMyMistake();
  const heading = useRef<HTMLHeadingElement>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<MistakeCheckResult | null>(null);
  const [tally, setTally] = useState({ right: 0, total: 0 });
  const question = questions[index]!;
  const written = question.answer_format === "fill_in_gap";
  const last = index === questions.length - 1;
  // Someone may have dealt with this question on another phone since the list was loaded.
  const gone = isApiError(check.error, "NOT_FOUND");

  const choose = (value: string) => { if (check.isError) check.reset(); setAnswer(value); };
  // Trying again repeats the same request, so an answer that did reach us is not refused the second time.
  const submit = () => check.mutate(
    { questionVersionId: question.question_version_id, ...(written ? { textAnswer: answer.trim() } : { optionId: answer }), requestKey: check.isError ? check.variables?.requestKey : undefined },
    { onSuccess: value => { setResult(value); setTally(previous => ({ right: previous.right + (value.is_correct ? 1 : 0), total: previous.total + 1 })); } },
  );
  const next = () => {
    if (last) return onDone(tally.right, tally.total);
    check.reset();
    setResult(null);
    setAnswer("");
    setIndex(index + 1);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const legend = <QuestionLegend ref={heading} position={index + 1} total={questions.length} prompt={question.prompt} />;

  return <Screen narrow>
    <StageProgress value={index + (result ? 1 : 0)} max={questions.length} label="Mistakes tried again" />
    <div className="group-box stage">
      <div className="stage-middle">
        <p className="text-sm text-ink-muted">{[question.course_code, question.topic].filter(Boolean).join(", ")}</p>
        {written ? <div className="answers">
          {legend}
          <label htmlFor="mistake-answer" className="mt-4 font-semibold">Fill in the blank</label>
          <Input id="mistake-answer" maxLength={240} autoComplete="off" value={answer} disabled={Boolean(result) || check.isPending} onChange={event => choose(event.target.value)} />
          {result && !result.is_correct && result.correct_text_answer ? <p>Correct answer: <MathText text={result.correct_text_answer} /></p> : null}
        </div> : <QuestionOptions
          name={`mistake-${question.question_version_id}`}
          legend={legend}
          options={question.options}
          value={answer || null}
          onChange={choose}
          disabled={Boolean(result) || check.isPending}
          reveal={result?.correct_option_id ? { correctOptionId: result.correct_option_id } : null}
        />}
        {gone ? <p role="status" className="text-ink-muted">This question isn&apos;t waiting for you any more. Go on to the next one.</p> : <InlineError error={check.error} />}
      </div>
    </div>
    <div aria-live="polite">
      {result ? <AnswerFeedback correct={result.is_correct} explanation={result.explanation} correction={result} options={question.options} correctOptionId={result.correct_option_id} selectedOptionId={written ? null : answer} report={question.source && question.source !== "bank" ? { targetType: "technical", reference: `“${question.prompt.slice(0, 120)}” from ${question.topic}` } : { targetType: "question", targetId: question.question_version_id }} animate /> : null}
    </div>
    <FooterBar>
      {result || gone
        ? <Button onClick={next}>{last ? "Finish" : "Next question"}</Button>
        : <>
          <Button variant="outline" onClick={() => onDone(tally.right, tally.total)}>Stop for now</Button>
          <Button onClick={submit} disabled={!answer.trim()} loading={check.isPending}>{check.isError ? "Try again" : "Check answer"}</Button>
        </>}
    </FooterBar>
  </Screen>;
}
