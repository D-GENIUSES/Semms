"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { QuestionOptions } from "@/components/attempt/question-options";
import { MathText } from "@/components/math/math-text";
import { PracticeCorrection } from "@/components/attempt/practice-correction";
import { QuestionActions } from "@/components/question-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FooterBar } from "@/components/ui/list";
import type { SharedStudyFeedback, SharedStudyQuestion, StudyLink } from "@/lib/shared-study";

export function SharedStudyPlayer({
  question, token, link, signInHref, startReport,
}: {
  question: SharedStudyQuestion;
  token: string;
  link: StudyLink;
  signInHref?: string;
  startReport: boolean;
}) {
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<SharedStudyFeedback | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer.trim() || pending || feedback || unavailable) return;
    setError("");
    setPending(true);
    try {
      const response = await fetch(`/q/${token}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      if (response.status === 404) {
        setUnavailable(true);
        setError("This question is no longer available.");
        return;
      }
      if (!response.ok) throw new Error();
      setFeedback(await response.json() as SharedStudyFeedback);
    } catch {
      setError("Couldn’t check your answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  const prompt = <span className="question-prompt whitespace-pre-line break-words"><MathText text={question.prompt} /></span>;
  const disabled = pending || unavailable || Boolean(feedback);

  return (
    <form className="shared-player" aria-label="Shared question" onSubmit={(event) => void submit(event)}>
      <div className="stage stage-middle">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words text-ink-muted">{question.topic ? `Shared with you from ${question.topic}` : "Shared with you"}</p>
          <QuestionActions report={question.report} link={link} signInHref={signInHref} startReport={startReport} />
        </div>
        {question.options.length ? (
          <QuestionOptions
            name="shared-answer"
            legend={prompt}
            options={question.options.map((option, index) => ({ ...option, label: String.fromCharCode(65 + index) }))}
            value={answer || null}
            onChange={setAnswer}
            disabled={disabled}
            reveal={feedback?.correct_option_id ? { correctOptionId: feedback.correct_option_id } : null}
          />
        ) : (
          <label className="flex flex-col gap-3">
            {prompt}
            <Input aria-label="Your answer" placeholder="Your answer" value={answer} onChange={(event) => setAnswer(event.target.value)} disabled={disabled} maxLength={500} />
          </label>
        )}
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
        <div aria-live="polite">
          {feedback ? (
            <div className="feedback-sheet" data-correct={feedback.correct}>
              <p className="feedback-title">{feedback.correct ? "You got it" : "Not quite"}</p>
              <p className="break-words">Correct answer: <MathText text={feedback.answer} /></p>
              <PracticeCorrection correction={feedback} options={question.options} correctOptionId={feedback.correct_option_id} selectedOptionId={answer} />
            </div>
          ) : null}
        </div>
      </div>
      <FooterBar>
        {feedback || unavailable ? <Button asChild><Link href="/home">Keep practising on Senns</Link></Button> : <Button type="submit" disabled={!answer.trim()} loading={pending}>Answer</Button>}
      </FooterBar>
    </form>
  );
}
