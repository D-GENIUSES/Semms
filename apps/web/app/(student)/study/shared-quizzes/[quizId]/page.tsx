"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { qk, type SharedQuiz } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { pluralize } from "@semms/core";
import { AnswerReview } from "@/components/attempt/answer-review";
import { QuestionLegend } from "@/components/attempt/question-legend";
import { QuestionOptions } from "@/components/attempt/question-options";
import { MathText } from "@/components/math/math-text";
import { StageProgress } from "@/components/shell/focus-shell";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { ScoreRing } from "@/components/ui/score-ring";
import { ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { useBeforeUnload } from "@/lib/hooks";

export default function SharedQuizPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const api = useSemmsApi();
  const query = useQuery({ queryKey: qk.sharedQuiz(quizId), queryFn: () => api.getSharedQuiz(quizId), staleTime: 10_000, refetchOnWindowFocus: true });
  const [playing, setPlaying] = useState(false);
  if (query.isPending) return <LoadingState label="Loading the quiz" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const quiz = query.data;
  if (playing && !quiz.submitted) return <Play quiz={quiz} onLeave={() => setPlaying(false)} />;
  return <Overview quiz={quiz} onStart={() => setPlaying(true)} />;
}

function Overview({ quiz, onStart }: { quiz: SharedQuiz; onStart: () => void }) {
  const closes = new Date(quiz.closes_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return <Screen narrow>
    <ScreenBar title={quiz.submitted ? "Your result" : "Shared quiz"} />
    <Group title={quiz.submitted ? undefined : quiz.title}>
      {quiz.submitted ? <div className="score-head">
        <ScoreRing value={quiz.my_score ?? 0} max={quiz.question_count} />
        <h2>{quiz.title}</h2>
        <p role="status" className="text-ink-muted">{quiz.my_score} of {quiz.question_count} correct</p>
      </div> : null}
      <Row className="detail-row" title="Course" trail={<RowValue>{quiz.course_code}, {quiz.course_title}</RowValue>} />
      <Row className="detail-row" title="Questions" trail={<RowValue>{quiz.question_count}</RowValue>} />
      <Row className="detail-row" title="Made by" trail={<RowValue>{quiz.mine ? "You" : quiz.created_by ?? "A classmate"}</RowValue>} />
      <Row className="detail-row" title={quiz.open ? "Closes" : "Closed"} trail={<RowValue>{closes}</RowValue>} />
    </Group>
    {quiz.open ? <ShareLink quiz={quiz} /> : null}
    {quiz.scores.length ? <Group title="Scores" note={quiz.entry_count > quiz.scores.length ? `The top ${quiz.scores.length} of ${quiz.entry_count}.` : undefined}>
      {quiz.scores.map((entry, index) => <Row key={index} highlight={entry.is_me} lead={<><span className="row-time">{index + 1}</span><Avatar name={entry.name} path={entry.avatar_path} size={40} /></>} title={entry.is_me ? "You" : entry.name} trail={<RowValue strong>{entry.score}</RowValue>} />)}
    </Group> : quiz.entry_count && !quiz.submitted ? <p className="screen-note">{pluralize(quiz.entry_count, "person has", "people have")} finished. You see the scores after your own try.</p> : null}
    {quiz.submitted ? <Group title="Questions"><ol>{quiz.questions.map((question, index) => {
      const at = (id: string | null | undefined) => { const found = question.options.findIndex((option) => option.id === id); return found < 0 ? undefined : found; };
      return <li key={question.question_version_id} className="result-question">
        <h3>Question {index + 1}</h3>
        <p className="question-prompt"><MathText text={question.prompt} /></p>
        <AnswerReview options={question.options.map((option) => option.body)} correct={at(question.correct_option_id)} selected={at(question.my_option_id)} explanation={question.explanation}
          optionExplanations={Object.fromEntries(question.options.flatMap((option, position) => question.option_explanations?.[option.id] ? [[String(position), question.option_explanations[option.id]!]] : []))}
          report={{ targetType: "question", targetId: question.question_version_id }} />
      </li>;
    })}</ol></Group> : null}
    <FooterBar>
      {quiz.submitted ? <><Button asChild variant="outline"><Link href="/study/shared-quizzes">All shared quizzes</Link></Button><Button asChild><Link href="/study/mistakes">My mistakes</Link></Button></>
        : <Button disabled={!quiz.open} onClick={onStart}>{quiz.open ? "Start quiz" : "This quiz has closed"}</Button>}
    </FooterBar>
  </Screen>;
}

function ShareLink({ quiz }: { quiz: SharedQuiz }) {
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const link = () => `${window.location.origin}/study/shared-quizzes/${quiz.id}`;
  async function copy() {
    try { await navigator.clipboard.writeText(link()); setCopied("done"); } catch { setCopied("failed"); }
  }
  async function share() {
    if (!navigator.share) return copy();
    const mine = quiz.submitted ? ` I got ${quiz.my_score} of ${quiz.question_count}.` : "";
    try { await navigator.share({ title: quiz.title, text: `${quiz.title} on Senns.${mine} Can you beat it?`, url: link() }); } catch { /* Closed without sharing. */ }
  }
  return <Group title="Send it to friends" padded>
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => void share()} className="flex-1"><Share2 aria-hidden /> Share link</Button>
      <Button variant="outline" onClick={() => void copy()} className="flex-1">{copied === "done" ? <Check aria-hidden /> : <Copy aria-hidden />} {copied === "done" ? "Copied" : "Copy link"}</Button>
    </div>
    <p role="status" className={copied === "failed" ? "text-sm" : "sr-only"}>{copied === "failed" ? "Copying was blocked. Copy the address from the top of your browser." : copied === "done" ? "Link copied" : ""}</p>
  </Group>;
}

function Play({ quiz, onLeave }: { quiz: SharedQuiz; onLeave: () => void }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const heading = useRef<HTMLHeadingElement>(null);
  const draftKey = `senns:shared-quiz:${quiz.id}`;
  const [answers, setAnswers] = useState<Record<string, string>>(() => { try { return JSON.parse(sessionStorage.getItem(draftKey) ?? "{}"); } catch { return {}; } });
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const answered = quiz.questions.filter((question) => answers[question.question_version_id]).length;
  useBeforeUnload(answered > 0);
  const submit = useMutation({
    mutationFn: () => api.submitSharedQuiz(quiz.id, answers),
    onSuccess: (result) => {
      try { sessionStorage.removeItem(draftKey); } catch { /* Nothing to clear. */ }
      qc.setQueryData(qk.sharedQuiz(quiz.id), result);
      void qc.invalidateQueries({ queryKey: qk.sharedQuizzes() });
      void qc.invalidateQueries({ queryKey: qk.mistakes() });
    },
    onSettled: () => setConfirming(false),
  });
  const question = quiz.questions[index]!;
  const last = index === quiz.questions.length - 1;
  const move = (next: number) => { setIndex(next); requestAnimationFrame(() => heading.current?.focus()); };
  const choose = (option: string) => {
    const next = { ...answers, [question.question_version_id]: option };
    setAnswers(next);
    try { sessionStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* Kept on screen. */ }
  };
  return <Screen narrow>
    <ScreenBar title={quiz.title} back={onLeave} />
    <StageProgress value={answered} max={quiz.questions.length} label="Questions answered" />
    <div className="group-box stage"><div className="stage-middle">
      <QuestionOptions name={`shared-${question.question_version_id}`} legend={<QuestionLegend ref={heading} position={index + 1} total={quiz.questions.length} prompt={question.prompt} />} options={question.options} value={answers[question.question_version_id] ?? null} onChange={choose} disabled={submit.isPending} />
      <InlineError error={submit.error} />
    </div></div>
    <FooterBar>
      <Button variant="outline" disabled={!index} onClick={() => move(index - 1)}>Previous</Button>
      {last ? <Button disabled={!answered} loading={submit.isPending} onClick={() => setConfirming(true)}>Finish</Button> : <Button onClick={() => move(index + 1)}>Next</Button>}
    </FooterBar>
    <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Finish the quiz?" description={answered < quiz.questions.length ? `You have answered ${answered} of ${quiz.questions.length}. You only get one try.` : "You only get one try, so check your answers first."} confirmLabel="Finish" onConfirm={() => submit.mutate()} />
  </Screen>;
}
