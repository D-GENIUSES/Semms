"use client";

import Link from "next/link";
import { PracticeCorrection } from "@/components/attempt/practice-correction";
import { indexedCorrectionOptions } from "@semms/core";
import { useParams } from "next/navigation";
import { Check, X } from "lucide-react";
import { StageProgress } from "@/components/shell/focus-shell";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { DoneTick } from "@/components/ui/done-tick";
import { FooterBar, Screen } from "@/components/ui/list";
import { ScoreRing } from "@/components/ui/score-ring";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { newRequestKey, qk } from "@semms/api";
import { celebrateActivity } from "@/lib/celebrate-activity";
import { useCourseOverview, useSemmsApi, useProfile, usePastPaper } from "@semms/api/react";

import { pastPaperCourseKey, isPaperAnswerPresent, isPaperQuestionScorable, isPaperAnswerCorrect, type PastPaper, type PaperAnswer } from "@semms/core";
import styles from "./exam.module.css";



type Paper = PastPaper;

export default function PastPaperExamPage() {
  const { offeringId, paperId } = useParams<{ offeringId: string; paperId: string }>();
  const overview = useCourseOverview(offeringId);
  const loaded = usePastPaper(overview.data?.offering_id ?? "", paperId);
  const paper = loaded.data as Paper | undefined;
  const matchesCourse = paper && pastPaperCourseKey(overview.data?.course.code ?? "") === pastPaperCourseKey(paper.courseCode);
  return <div className={styles.page}>
    <ScreenBar title={matchesCourse ? paper.title : "Past paper"} />
    {loaded.isPending && !overview.isError ? <div className={styles.state}>Loading paper…</div> : loaded.isError ? <div className={styles.state}>This paper could not be opened. <button onClick={() => void loaded.refetch()}>Try again</button></div> : !paper || (overview.data && !matchesCourse) ? <div className={styles.state}>This past paper is unavailable for this course.</div>
      : overview.isError ? <div className={styles.state}>Your course could not be verified. Return to Study and open this paper from the course page.</div>
        : !overview.data ? <div className={styles.state}>Loading paper…</div>
        : <Exam key={`${offeringId}:${paper.id}`} paper={paper} offeringId={offeringId} />}
  </div>;
}

function Exam({ paper: opened, offeringId }: { paper: Paper; offeringId: string }) {
  // The answers arrive only once the student finishes. Older servers still send them with the paper.
  const [marked, setMarked] = useState<Paper | null>(opened.answersWithheld ? null : opened);
  const paper = marked ?? opened;
  const [marking, setMarking] = useState<"idle" | "loading" | "failed">("idle");
  const api = useSemmsApi();
  const qc = useQueryClient();
  const profile = useProfile();
  const owner = profile.data?.id;
  const [completionId] = useState(newRequestKey);
  const [streakSync, setStreakSync] = useState<"pending" | "saved" | "failed">("pending");
  const savingActivity = useRef(false);
  const [answers, setAnswers] = useState<Record<number, PaperAnswer>>({});
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (ended) return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [ended, startedAt]);

  const question = paper.questions[index];
  const unit = paper.responseUnit === "part" ? "Part" : "Question";
  const units = paper.responseUnit === "part" ? "Parts" : "Questions";
  const answered = Object.values(answers).filter(isPaperAnswerPresent).length;
  const syncActivity = useCallback(async () => {
    if (!answered || savingActivity.current || streakSync === "saved") return;
    savingActivity.current = true;
    try {
      await api.recordPastPaperActivity({ completionId, offeringId, paperId: paper.id, revision: paper.revision, answered });
      await celebrateActivity(api, qc, `past-paper:${completionId}`, owner);
      setStreakSync("saved");
    } catch { setStreakSync("failed"); }
    finally { savingActivity.current = false; }
  }, [answered, api, completionId, offeringId, paper.id, owner, qc, streakSync, paper.revision]);
  useEffect(() => {
    if (!ended || !answered || streakSync !== "pending") return;
    const timer = setTimeout(() => void syncActivity(), 0);
    return () => clearTimeout(timer);
  }, [ended, answered, streakSync, syncActivity]);
  useEffect(() => {
    if (!ended || streakSync === "saved") return;
    const retry = () => void syncActivity();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [ended, streakSync, syncActivity]);
  const scoredQuestions = paper.questions.filter(isPaperQuestionScorable).length;
  const remaining = paper.durationMinutes ? Math.max(0, paper.durationMinutes * 60 - elapsed) : null;
  const timeExpired = remaining === 0;
  const score = paper.questions.reduce((total, item, questionIndex) => total + (isPaperAnswerCorrect(item, answers[questionIndex]) ? 1 : 0), 0);
  const select = (questionIndex: number) => setIndex(Math.max(0, Math.min(paper.questions.length - 1, questionIndex)));
  const keyNav = (event: KeyboardEvent<HTMLButtonElement>, questionIndex: number) => {
    if (event.key === "ArrowRight") { event.preventDefault(); select(questionIndex + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); select(questionIndex - 1); }
  };
  const mark = async () => {
    if (marked || marking === "loading") return;
    setMarking("loading");
    try {
      setMarked(await api.finishPastPaper({ offeringId, paperId: opened.id, revision: opened.revision ?? 0 }));
      setMarking("idle");
      // Wrong answers come back in My mistakes. Missing this never gets in the way of the result.
      const given = Object.fromEntries(opened.questions.flatMap((item, questionIndex) => item.id && isPaperAnswerPresent(answers[questionIndex]) ? [[item.id, answers[questionIndex]!]] : []));
      if (Object.keys(given).length) void api.recordPastPaperAnswers({ offeringId, paperId: opened.id, revision: opened.revision ?? 0, answers: given }).then(() => qc.invalidateQueries({ queryKey: qk.mistakes() }), () => {});
    } catch { setMarking("failed"); }
  };
  const end = () => { setEnded(true); setConfirmEnd(false); setShowResult(true); void mark(); };
  if (ended && !marked) return <Screen narrow>
    <section className="group-box result-head" aria-live="polite">
      <h2>Exam finished</h2>
      {marking === "failed"
        ? <p role="alert">Your answers are still here, but we couldn&apos;t load the solutions. Check your connection and try again. Keep this page open.</p>
        : <p role="status">Checking your answers…</p>}
    </section>
    <FooterBar><Button onClick={() => void mark()} loading={marking === "loading"}>Try again</Button></FooterBar>
  </Screen>;
  if (ended) return <Screen narrow>
    <section className="group-box result-head" aria-live="polite">
      {scoredQuestions ? <ScoreRing value={score} max={scoredQuestions} tone={score * 2 >= scoredQuestions ? "good" : "low"} /> : <DoneTick />}
      <h2>Exam finished</h2>
      {scoredQuestions ? scoredQuestions < paper.questions.length ? <p>Only objective questions with verified answers count in this score. Check your written answers yourself.</p> : null : <p>This paper is not marked automatically. Go through the solutions to check your written answers.</p>}
      {streakSync === "failed" ? <p role="status">Reconnect to update your streak. <button type="button" className="text-action" onClick={() => void syncActivity()}>Retry</button></p> : null}
      <dl className="stat-strip">
        <div><dt>answered</dt><dd>{answered} of {paper.questions.length}</dd></div>
        <div><dt>time used</dt><dd>{formatTime(elapsed)}</dd></div>
      </dl>
    </section>
    <FooterBar>
      <Button asChild variant="outline"><Link href={`/study/courses/${offeringId}/past-questions`}>Back to papers</Link></Button>
      <Button onClick={() => { setEnded(false); setShowResult(true); select(0); }}>Review answers</Button>
    </FooterBar>
  </Screen>;
  if (!question) return <div className={styles.state}>This paper has no readable questions.</div>;
  // Official marking guides keep their own labelled box; our explanations join the option reasons.
  const teachesSolution = question.type !== "written" && question.type !== "fill_in_gap" && question.correct != null && question.solution?.provenance === "authored";
  return <>
    {paper.notes ? <p className={styles.state}>{paper.notes}</p> : null}
    <ScreenActions>
      <span className={cn("stage-timer", remaining != null && remaining < 300 && "is-low")}><span className="sr-only">{remaining == null ? "Time used" : "Time left"} </span>{formatTime(remaining ?? elapsed)}</span>
      <button type="button" onClick={() => setConfirmEnd(true)}>End</button>
    </ScreenActions>
    <StageProgress value={answered} max={paper.questions.length} label="Questions answered" />
    {timeExpired ? <p className={styles.timeUp} role="status">Time is up. End the exam to review your answers.</p> : null}
    <section className={styles.questionCard} aria-labelledby="question-prompt">
      <p className="question-count">{unit} {index + 1} of {paper.questions.length}</p>
      <h2 id="question-prompt" className="question-prompt">{question.prompt}</h2>
      {question.marks ? <p className="text-sm text-ink-muted">{question.marks} marks{question.type === "written" ? ", mark this one yourself" : ""}</p> : null}
      {question.type === "written" || question.type === "fill_in_gap" ? <div className={styles.writtenAnswer}>
        <label htmlFor="paper-response">{question.type === "written" ? (paper.responseUnit === "part" ? "Your answers for this part" : "Your answer") : "Complete the blank"}</label>
        {question.type === "written" ? <textarea id="paper-response" rows={7} maxLength={20000} value={typeof answers[index] === "string" ? answers[index] : ""} disabled={timeExpired || showResult} onChange={event => setAnswers(previous => ({ ...previous, [index]: event.target.value }))} />
          : <input id="paper-response" autoComplete="off" maxLength={1000} value={typeof answers[index] === "string" ? answers[index] : ""} disabled={timeExpired || showResult} onChange={event => setAnswers(previous => ({ ...previous, [index]: event.target.value }))} />}
        {showResult && question.type === "fill_in_gap" && isPaperQuestionScorable(question) ? <p>{isPaperAnswerCorrect(question, answers[index]) ? "Correct" : "Incorrect"} · Accepted answer: {question.acceptedAnswers?.join(" / ")}</p> : null}
      </div> : <div className="answers mt-5" role="group" aria-label="Answer options">
        {question.options.map((option, optionIndex) => {
          const selected = answers[index] === optionIndex;
          const correct = showResult && question.correct === optionIndex;
          const wrong = showResult && selected && question.correct != null && !correct;
          return <button key={`${index}-${optionIndex}`} type="button" className="answer" data-state={correct ? "right" : wrong ? "wrong" : selected ? "picked" : undefined} aria-pressed={selected} disabled={timeExpired || showResult} onClick={() => setAnswers(previous => ({ ...previous, [index]: optionIndex }))}>
            <span className="answer-letter" aria-hidden>{correct ? <Check size={17} strokeWidth={3} /> : wrong ? <X size={17} strokeWidth={3} /> : String.fromCharCode(65 + optionIndex)}</span><span className="answer-text">{option}</span>
          </button>;
        })}
      </div>}
      {showResult && question.type !== "written" && question.type !== "fill_in_gap" && question.correct != null ? <p className={styles.answerNotice}><Check size={16} /> Correct answer: {String.fromCharCode(65 + question.correct)}</p> : null}
      {showResult && question.type !== "written" && question.type !== "fill_in_gap" && question.correct == null ? <p className="text-ink-muted">The answer to this question has not been confirmed yet, so it is not marked.</p> : null}
      {showResult && ((question.solution && !teachesSolution) || (question.type === "written" && question.rubric)) ? <div className={styles.solution}>
        <h3>{question.solution?.provenance === "official" ? "Solution / marking guide" : "Study explanation"}</h3>
        <p>{question.solution?.text}</p>
        {question.type === "written" ? <><p>{question.rubric}</p><p>Compare your response with this guide. Written answers are not automatically graded.</p></> : null}
      </div> : showResult && question.type === "written" ? <p>No verified solution is available. This written answer is not automatically graded.</p> : null}
      {showResult && question.type !== "written" && question.type !== "fill_in_gap" && question.correct != null ? <PracticeCorrection correction={{ explanation: teachesSolution ? question.solution?.text : null, option_explanations: question.option_explanations, note_references: question.note_references }} options={indexedCorrectionOptions(question.options)} correctOptionId={String(question.correct)} selectedOptionId={typeof answers[index] === "number" ? String(answers[index]) : null} showUnanswered showMissing={!question.solution} report={{ targetType: "technical", reference: `past paper “${paper.title}”, question ${index + 1}` }} /> : null}
      {showResult && (question.type === "written" || question.type === "fill_in_gap") ? <PracticeCorrection correction={{ note_references: question.note_references }} /> : null}
    </section>
    <section className={styles.questionMap} aria-label={`All ${units.toLowerCase()}`}>
      <div className="stage-count"><h2>{answered} of {paper.questions.length} answered</h2><span>{paper.questions.length - answered} left</span></div>
      <div className="question-map"><ol>{paper.questions.map((_, questionIndex) => <li key={questionIndex}><button type="button" onClick={() => select(questionIndex)} onKeyDown={event => keyNav(event, questionIndex)} aria-label={`${unit} ${questionIndex + 1}${isPaperAnswerPresent(answers[questionIndex]) ? ", answered" : ", unanswered"}`} aria-current={index === questionIndex ? "step" : undefined} data-status={isPaperAnswerPresent(answers[questionIndex]) ? "saved" : "not_answered"}>{questionIndex + 1}</button></li>)}</ol></div>
    </section>
    <FooterBar>
      <Button variant="outline" disabled={index === 0} onClick={() => select(index - 1)}>Previous</Button>
      {index === paper.questions.length - 1 ? <Button onClick={() => setConfirmEnd(true)}>Finish</Button> : <Button onClick={() => select(index + 1)}>Next</Button>}
    </FooterBar>
    <ConfirmDialog
      open={confirmEnd}
      onOpenChange={setConfirmEnd}
      title="End this exam?"
      description={paper.answerKeyAvailable ? `${answered} of ${paper.questions.length} ${units.toLowerCase()} answered. You can review your answers before leaving.` : "Check your written answers yourself. Only objective questions with verified answers get a score."}
      confirmLabel="End exam"
      cancelLabel="Keep going"
      onConfirm={end}
    />
  </>;
}

function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
