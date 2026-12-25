import { Check, X } from "lucide-react";
import { QuestionActions } from "@/components/question-actions";
import { MathText } from "@/components/math/math-text";
import { PracticeCorrection } from "./practice-correction";
import type { AttemptQuestion } from "@semms/api";
import { CorrectnessBadge } from "./answer-feedback";

function optionLabel(q: AttemptQuestion, optionId: string | null | undefined): string | null {
  if (!optionId) return null;
  const i = q.options.findIndex((o) => o.id === optionId);
  const o = q.options[i];
  return o ? `${String.fromCharCode(65 + i)}. ${o.body}` : null;
}

export function ResultQuestion({ question, total, study }: { question: AttemptQuestion; total: number; study?: boolean; reteach?: { lesson_id: string; lesson_title: string } }) {
  const yours = question.saved?.text_answer ?? optionLabel(question, question.saved?.option_id);
  const fb = question.feedback;
  const correct = fb?.correct_text_answer ?? optionLabel(question, fb?.correct_option_id);
  const isCorrect = Boolean(fb?.is_correct && question.saved);
  return (
    <article id={`result-q-${question.position}`} tabIndex={-1} aria-labelledby={`result-q-${question.position}-title`} className="result-question">
      <div className="result-question-head">
        <h3 id={`result-q-${question.position}-title`}>Question {question.position} of {total}</h3>
        {fb ? <CorrectnessBadge correct={isCorrect} /> : null}
        {study ? <QuestionActions source={{ kind: "bank", version: question.question_version_id }} report={{ targetType: "question", targetId: question.question_version_id }} /> : null}
      </div>
      <p className="question-prompt"><MathText text={question.prompt} /></p>
      <dl>
        <div className="answer" data-state={fb ? (isCorrect ? "right" : yours ? "wrong" : undefined) : undefined}>
          {fb && yours ? <span className="answer-letter" aria-hidden>{isCorrect ? <Check size={17} strokeWidth={3} /> : <X size={17} strokeWidth={3} />}</span> : null}
          <dt className="sr-only">Your answer</dt>
          <dd className="answer-text"><MathText text={yours ?? "You did not answer"} /></dd>
        </div>
        {fb && !isCorrect ? <div className="answer" data-state="right">
          <span className="answer-letter" aria-hidden><Check size={17} strokeWidth={3} /></span>
          <dt className="sr-only">Correct answer</dt>
          <dd className="answer-text"><MathText text={correct ?? "Unavailable"} /></dd>
        </div> : null}
      </dl>
      {fb ? (
        <details className="why-box" open={!isCorrect}>
          <summary>{isCorrect ? "See the explanation" : "Explanation"}</summary>
          <PracticeCorrection correction={fb} options={question.options} correctOptionId={fb.correct_option_id} selectedOptionId={question.saved?.option_id} report={{ targetType: "question", targetId: question.question_version_id }} />
        </details>
      ) : <p className="text-sm text-ink-muted">Answer details aren&apos;t available for this result.</p>}
    </article>
  );
}
