"use client";

import { LockKeyhole } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { isApiError } from "@semms/api";
import type { LecturerQuizDetail } from "@semms/api";
import { useQueryClient } from "@tanstack/react-query";
import { celebrateActivity } from "@/lib/celebrate-activity";
import { useCourseQuiz, useSemmsApi } from "@semms/api/react";
import type { LecturerQuizAttempt } from "@semms/core";
import { canonicalAnswerToDisplayIndex, isNestedOptionOrdersForQuestions } from "@semms/core";
import { MathText } from "@/components/math/math-text";
import { QuestionOptions } from "@/components/attempt/question-options";
import { StageProgress } from "@/components/shell/focus-shell";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { CenterStage, FooterBar, Group, Row, RowValue, Screen, StatusPill } from "@/components/ui/list";
import { ScoreRing } from "@/components/ui/score-ring";
import { LoadingState } from "@/components/ui/states";
import { Input, Textarea } from "@/components/ui/input";
import { Failure, useChallengeClock } from "@/components/challenges/course-challenges";
import { QuizIntegrityGuard, formatQuizFlagLabel } from "./quiz-integrity-guard";
import { QuizQuestionReview } from "./quiz-editor";
import { QuizRoster, quizApi } from "./course-quizzes";
import { QuizStateBadge, QuizStudentStatus, formatQuizWindow } from "./quiz-ui";
import { lecturerQuizError } from "@/lib/lecturer-quiz-api";

const QuizEditor = dynamic(() => import("./quiz-editor").then((m) => ({ default: m.QuizEditor })), {
  loading: () => <p className="text-sm text-ink-muted" role="status">Loading editor…</p>,
});

function displaySelection(attempt: LecturerQuizAttempt, displayIndex: number): number | undefined {
  const order = attempt.question_order;
  const perm = attempt.option_orders?.[displayIndex];
  if (!order || !perm) {
    const answer = attempt.answers[String(displayIndex)];
    return typeof answer === "number" ? answer : undefined;
  }
  const cq = Number(order[displayIndex]);
  const canonical = attempt.answers[String(cq)] ?? attempt.answers[cq];
  if (typeof canonical !== "number") return undefined;
  return canonicalAnswerToDisplayIndex(perm, Number(canonical));
}

function displayResponse(attempt: LecturerQuizAttempt, displayIndex: number): string {
  const canonicalIndex = attempt.question_order?.[displayIndex] ?? displayIndex;
  const value = attempt.answers[String(canonicalIndex)] ?? attempt.answers[canonicalIndex];
  return typeof value === "string" ? value : typeof value === "object" && value ? value.response : "";
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

function beginSpeechInput(onText: (text: string) => void, onEnd: () => void): SpeechRecognitionLike | null {
  const speechWindow = window as typeof window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = navigator.language || "en-NG";
  recognition.interimResults = false;
  recognition.onresult = (event) => {
    const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim();
    if (transcript) onText(transcript);
  };
  recognition.onend = onEnd;
  recognition.onerror = onEnd;
  recognition.start();
  return recognition;
}

export function QuizRoom({ id, initialDetail }: { id: string; initialDetail?: LecturerQuizDetail }) {
  const searchParams = useSearchParams();
  const preview = searchParams.get("preview") === "1";
  const [actionError, setActionError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const query = useCourseQuiz(id, initialDetail);
  const api = useSemmsApi();
  const qc = useQueryClient();
  const activeAttempt = useRef<string | null>(null);
  useEffect(() => {
    const attempt = query.data?.attempt;
    if (query.data?.teacher || preview || !attempt) return;
    if (!attempt.submitted_at) { activeAttempt.current = attempt.id; return; }
    if (activeAttempt.current !== attempt.id || !Object.keys(attempt.answers).length) return;
    activeAttempt.current = null;
    void celebrateActivity(api, qc, `quiz:${attempt.id}`).catch(() => {});
  }, [query.data, preview, api, qc]);
  async function act(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setActionError(null);
    try { await action(); await query.refetch(); } catch (e) { setActionError(e); } finally { setBusy(false); }
  }
  if (isApiError(query.error, "FORBIDDEN") || isApiError(query.error, "NOT_ENROLLED")) {
    return (
      <Screen narrow>
        <CenterStage>
          <span className="stage-icon"><LockKeyhole size={38} strokeWidth={1.8} aria-hidden /></span>
          <h1>Quiz unavailable for your account</h1>
          <p>When a lecturer publishes a quiz, it becomes available to students enrolled in that class.</p>
          <Button asChild variant="outline"><Link href={preview ? "/lecturer" : "/home"}>Back</Link></Button>
        </CenterStage>
      </Screen>
    );
  }
  if (!query.data) return <><Failure error={query.error} retry={() => void query.refetch()} />{query.isPending ? <LoadingState label="Loading quiz…" /> : null}</>;
  const d = query.data;
  const q = d.quiz;
  if (d.teacher && q.state === "draft") return <QuizEditor offering={q.offering_id} initial={d} classroomId={q.classroom_id} />;
  const studentPreview = Boolean(d.teacher && preview);
  const asStudent = !d.teacher || studentPreview;
  const windowLine = formatQuizWindow(q.opens_at, q.closes_at);
  const instructions = q.instructions?.trim() || "Follow your lecturer’s directions for this class quiz.";
  const attemptInProgress = Boolean(d.attempt && !d.attempt.submitted_at && d.questions.length);
  return (
    <Screen narrow={asStudent}>
      <ScreenBar title={q.title} back={q.classroom_id ? `${d.teacher ? "/lecturer" : ""}/classrooms/${q.classroom_id}` : d.teacher ? `/lecturer/courses/${q.offering_id}/quizzes` : `/study/courses/${d.viewer_offering_id ?? q.offering_id}/assessments?tab=class-quizzes`} />
      {attemptInProgress && asStudent ? null : (
        <Group title={asStudent && !d.attempt?.submitted_at ? "Before you start" : "About this quiz"} action={<span className="flex items-center gap-2">{studentPreview ? <StatusPill>Student preview</StatusPill> : null}<QuizStateBadge state={q.state} /></span>}>
          <dl className="stat-strip">
            <div><dt>questions</dt><dd>{q.question_count}</dd></div>
            <div><dt>minutes</dt><dd>{q.duration_minutes}</dd></div>
            <div><dt>{q.max_attempts === 1 ? "attempt" : "attempts"}</dt><dd>{q.max_attempts}</dd></div>
          </dl>
          <Row className="detail-row" title="Open" trail={<RowValue>{windowLine}</RowValue>} />
          <p className="group-note whitespace-pre-wrap border-t border-line pt-4">{instructions}</p>
        </Group>
      )}
      <Failure error={actionError ? new Error(lecturerQuizError(actionError)) : query.error} retry={() => { setActionError(null); void query.refetch(); }} />
      {q.state === "cancelled" ? <p role="status" className="screen-note">This quiz was cancelled. No score is recorded.</p> : asStudent ? (
        <>
          {studentPreview ? (
            <p className="screen-note" role="status">This is a preview. Students start and submit from this screen. Live results stay in your lecturer workspace.</p>
          ) : null}
          <QuizStudentStatus
            state={q.state}
            opensAt={q.opens_at}
            closesAt={q.closes_at}
            questionCount={q.question_count}
            durationMinutes={q.duration_minutes}
            maxAttempts={q.max_attempts}
            attemptsUsed={d.attempts_used}
            submitted={Boolean(d.attempt?.submitted_at)}
            attemptInProgress={attemptInProgress}
          />
          {(q.state === "open" || d.attempt) && (
            <StudentQuizFlow
              detail={d}
              refresh={() => void query.refetch()}
              busy={busy}
              act={act}
              preview={studentPreview}
            />
          )}
          {!studentPreview && d.attempt?.submitted_at ? <QuizResults detail={d} /> : null}
        </>
      ) : (
        <>
          {q.state !== "draft" ? (
            <ExtendQuizClose quiz={q} busy={busy} act={act} />
          ) : null}
          {q.state !== "closed" && q.state !== "draft" ? (
            <Button className="self-start" disabled={busy} variant="danger-outline" onClick={() => { if (window.confirm("Cancel this quiz?")) void act(() => quizApi().cancel(id)); }}>Cancel quiz</Button>
          ) : null}
          <QuizRoster offering={q.offering_id} quizId={id} />
          {d.questions.some((question) => question.type === "written" || question.type === "oral") ? <WrittenResponseReview quizId={id} /> : null}
          {d.questions.length ? <QuizQuestionReview questions={d.questions} /> : null}
        </>
      )}
    </Screen>
  );
}

function ExtendQuizClose({
  quiz,
  busy,
  act,
}: {
  quiz: LecturerQuizDetail["quiz"];
  busy: boolean;
  act: (fn: () => Promise<unknown>) => void;
}) {
  const [closesAt, setClosesAt] = useState(() => {
    if (!quiz.closes_at) return "";
    const date = new Date(quiz.closes_at);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  return (
    <Group><div className="form-inline">
      <label className="block flex-1 min-w-48 text-sm">
        Extend close time
        <Input
          type="datetime-local"
          value={closesAt}
          disabled={busy}
          onChange={(event) => setClosesAt(event.target.value)}
        />
      </label>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy || !closesAt}
        onClick={() => {
          const iso = new Date(closesAt).toISOString();
          void act(() => quizApi().extend(quiz.id, quiz.revision, iso));
        }}
      >
        Extend quiz
      </Button>
    </div></Group>
  );
}

function QuizIntake({
  detail,
  onStart,
  busy,
  preview = false,
}: {
  detail: LecturerQuizDetail;
  onStart: (matric: string, displayName: string) => void;
  busy: boolean;
  preview?: boolean;
}) {
  const [matric, setMatric] = useState(detail.profile?.matric_number ?? "");
  const [displayName, setDisplayName] = useState(detail.profile?.display_name ?? "");
  const q = detail.quiz;
  return (
    <>
      <Group title="Check your details" padded note="Your lecturer sees these next to your score.">
        <Field id="quiz-name" label="Your name">
          <Input required minLength={2} maxLength={60} value={displayName} onChange={e => setDisplayName(e.target.value)} autoComplete="name" disabled={preview} placeholder={preview ? "Student name" : "Enter your name"} />
        </Field>
        <Field id="quiz-matric" label="Matriculation number">
          <Input required value={matric} onChange={e => setMatric(e.target.value)} autoComplete="off" disabled={preview} placeholder={preview ? "Student matriculation number" : undefined} />
        </Field>
        <p>Department<strong className="mt-1 block font-semibold">{detail.profile?.department ?? (preview ? "Student department" : "Not set")}</strong></p>
      </Group>
      <p className="screen-note" role="status">You have used {detail.attempts_used} of {q.max_attempts} {q.max_attempts === 1 ? "attempt" : "attempts"}. Stay on this page during the quiz: leaving it is recorded.</p>
      <FooterBar>
        <Button disabled={preview || busy || matric.trim().length < 3 || displayName.trim().length < 2} onClick={() => onStart(matric.trim(), displayName.trim())}>
          {preview ? "Start quiz (students only)" : "Start quiz"}
        </Button>
      </FooterBar>
    </>
  );
}

function StudentQuizFlow({
  detail,
  refresh,
  busy,
  act,
  preview = false,
}: {
  detail: LecturerQuizDetail;
  refresh: () => void;
  busy: boolean;
  act: (fn: () => Promise<unknown>) => void;
  preview?: boolean;
}) {
  const q = detail.quiz;
  if (preview) {
    return <QuizIntake detail={detail} busy={busy} preview onStart={() => undefined} />;
  }
  if (q.state === "open" && !detail.attempt) {
    const used = detail.attempts_used >= q.max_attempts;
    if (used) return <p className="text-sm">You have used all {q.max_attempts} attempt(s).</p>;
    return <QuizIntake detail={detail} busy={busy} onStart={(matric, displayName) => void act(() => quizApi().start(detail.quiz.id, matric, displayName))} />;
  }
  if (detail.attempt && !detail.attempt.submitted_at && detail.questions.length) {
    const badShuffle = !isNestedOptionOrdersForQuestions(detail.attempt.option_orders, detail.questions.map((question) => question.type === "mcq" || !question.type ? question.options?.length ?? 0 : 0));
    if (badShuffle) {
      return (
        <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">
          This attempt was started before a server fix and cannot save answers safely. Start a new attempt (if allowed) or ask your lecturer to republish the quiz.
        </p>
      );
    }
    return <QuizAttemptView key={detail.attempt.id} detail={detail} refresh={refresh} />;
  }
  return null;
}

function QuizResults({ detail }: { detail: LecturerQuizDetail }) {
  const a = detail.attempt!;
  const review = detail.questions.some((x) => x.correct != null || x.expected_answer != null);
  const manualQuestions = detail.questions.filter((question) => question.type === "written" || question.type === "oral");
  const manualPending = detail.questions.some((question, displayIndex) => {
    if (question.type !== "written" && question.type !== "oral") return false;
    const canonical = a.question_order?.[displayIndex] ?? displayIndex;
    const response = a.answers[String(canonical)];
    return typeof response !== "object" || response === null || response.score === undefined;
  });
  const autoQuestionCount = detail.questions.filter((question) => !["written", "oral"].includes(question.type ?? "mcq")).length;
  return (
    <>
      <Group>
        <div className="score-head">
          <ScoreRing value={a.score ?? 0} max={manualQuestions.length ? autoQuestionCount : detail.quiz.question_count} />
          <p role="status"><strong>{manualQuestions.length ? `${a.score ?? 0} of ${autoQuestionCount} marked by the app` : `${a.score ?? 0} of ${detail.quiz.question_count} correct`}</strong></p>
          {manualQuestions.length ? <p className="text-ink-muted">Your lecturer marks written and spoken answers{manualPending ? ". Your final score is not ready yet." : "."}</p> : null}
          {review ? null : <p className="text-ink-muted">Your lecturer chose not to show the answers for this quiz.</p>}
        </div>
      </Group>
      {review ? <QuizQuestionReview questions={detail.questions} attempt={a} title={detail.quiz.title} /> : null}
    </>
  );
}

type WrittenResponseRow = {
  attempt_id: string;
  student_name: string;
  matric_number: string;
  question_index: number;
  question_type: "written" | "oral";
  prompt: string;
  expected_answer: string;
  response: string;
  score: 0 | 1 | null;
  feedback: string | null;
};

function WrittenResponseReview({ quizId }: { quizId: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<WrittenResponseRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  async function load() {
    setLoading(true);
    try {
      const result = await quizApi().writtenResponses(quizId);
      setItems(result.items);
      setOpen(true);
      setMessage(null);
    } catch (error) {
      setMessage(lecturerQuizError(error));
    } finally { setLoading(false); }
  }
  async function grade(item: WrittenResponseRow, score: 0 | 1) {
    const key = `${item.attempt_id}:${item.question_index}`;
    setSavingKey(key); setMessage(null);
    try {
      await quizApi().gradeWrittenResponse(quizId, item.attempt_id, item.question_index, score, feedback[key] ?? item.feedback ?? "");
      setItems((current) => current.map((row) => row.attempt_id === item.attempt_id && row.question_index === item.question_index ? { ...row, score, feedback: feedback[key] ?? row.feedback } : row));
    } catch (error) { setMessage(lecturerQuizError(error)); }
    finally { setSavingKey(null); }
  }
  return <Group title="Written and spoken answers" action={
      <Button size="sm" variant="outline" onClick={() => open ? setOpen(false) : void load()} loading={loading}>{open ? "Hide" : "Review"}</Button>}>
    {open ? <div className="group-body">
      {message ? <p role="alert" className="text-sm text-danger">{message}</p> : null}
      {!items.length && !loading ? <p className="text-sm text-ink-muted">No submitted written or oral responses yet.</p> : null}
      {items.map((item) => {
        const key = `${item.attempt_id}:${item.question_index}`;
        return <article key={key} className="space-y-2 rounded-control border border-line p-3">
          <p className="text-xs font-semibold text-ink-muted">{item.student_name} · {item.matric_number} · Question {item.question_index + 1} · {item.question_type === "oral" ? "Oral" : "Written"}</p>
          <p className="text-sm font-medium"><MathText text={item.prompt} /></p>
          <p className="whitespace-pre-wrap rounded-control bg-surface-page p-2 text-sm">{item.response || "No response"}</p>
          <p className="text-xs text-ink-muted">Model answer: {item.expected_answer}</p>
          <Textarea maxLength={2000} value={feedback[key] ?? item.feedback ?? ""} onChange={(event) => setFeedback((current) => ({ ...current, [key]: event.target.value }))} placeholder="Feedback for the student (optional)" aria-label="Feedback for student" />
          <div className="flex flex-wrap items-center gap-2"><Button size="sm" variant={item.score === 1 ? "primary" : "outline"} disabled={savingKey === key} onClick={() => void grade(item, 1)}>Award 1 point</Button><Button size="sm" variant={item.score === 0 ? "primary" : "outline"} disabled={savingKey === key} onClick={() => void grade(item, 0)}>Award 0 points</Button>{item.score !== null ? <span className="text-xs text-ink-muted">Graded · {item.score}/1</span> : null}</div>
        </article>;
      })}
    </div> : null}
  </Group>;
}

export function QuizAttemptView({ detail, refresh }: { detail: LecturerQuizDetail; refresh: () => void }) {
  const [attempt, setAttempt] = useState(detail.attempt!);
  const [index, setIndex] = useState(0);
  const [pending, setPending] = useState<{ question: number; option: number } | null>(null);
  const [responseDraft, setResponseDraft] = useState(() => displayResponse(attempt, index));
  const savedResponse = displayResponse(attempt, index);
  const [draftSource, setDraftSource] = useState({ saved: savedResponse, index });
  if (draftSource.saved !== savedResponse || draftSource.index !== index) {
    // A save can come back while the student is still typing. Never replace newer words with older ones.
    if (draftSource.index !== index || responseDraft === draftSource.saved) setResponseDraft(savedResponse);
    setDraftSource({ saved: savedResponse, index });
  }
  const [dictating, setDictating] = useState(false);
  const speechRecognition = useRef<SpeechRecognitionLike | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [flags, setFlags] = useState(0);
  const [flagPending, setFlagPending] = useState(false);
  const active = useRef(false);
  const mounted = useRef(true);
  const seenEnd = useRef(false);
  const now = useChallengeClock(detail.server_time);
  const seconds = Math.max(0, Math.ceil((Date.parse(attempt.expires_at) - now) / 1000));
  const onFlagsChange = useCallback((nextFlags: number, pendingUpload: boolean) => {
    setFlags(nextFlags);
    setFlagPending(pendingUpload);
  }, []);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (!active.current) setAttempt(c => detail.attempt!.revision >= c.revision ? detail.attempt! : c); }, [detail.attempt]);

  useEffect(() => () => speechRecognition.current?.stop(), []);
  useEffect(() => { if (seconds === 0 && !seenEnd.current) { seenEnd.current = true; refresh(); } }, [seconds, refresh]);
  async function save(choice: { question: number; option: number }) {
    if (active.current || !seconds) return;
    active.current = true; setPending(choice); setSaving(true); setError(null);
    try {
      const result = await quizApi().answer(detail.quiz.id, choice.question, choice.option, attempt.revision);
      if (mounted.current) { setAttempt(result.attempt!); setPending(null); }
    } catch (e) { if (mounted.current) setError(e); }
    finally { active.current = false; if (mounted.current) setSaving(false); }
  }
  const typed = (detail.questions[index]?.type ?? "mcq") !== "mcq";
  const unsaved = typed && responseDraft !== savedResponse;
  /** Saves what is typed. Gives back the newest attempt, or null when it could not be saved. */
  async function saveResponse(): Promise<LecturerQuizAttempt | null> {
    if (!unsaved) return attempt;
    if (active.current || !seconds) return null;
    active.current = true; setSaving(true); setError(null);
    try {
      const result = await quizApi().answerWritten(detail.quiz.id, index, responseDraft, attempt.revision);
      if (mounted.current) setAttempt(result.attempt!);
      return result.attempt!;
    } catch (e) { if (mounted.current) setError(e); return null; }
    finally { active.current = false; if (mounted.current) setSaving(false); }
  }
  const saveLatest = useRef(saveResponse);
  useEffect(() => { saveLatest.current = saveResponse; });
  const closing = seconds > 0 && seconds <= 5;
  useEffect(() => {
    if (!unsaved || saving) return;
    const timer = window.setTimeout(() => void saveLatest.current(), closing ? 0 : error ? 5000 : 1200);
    return () => window.clearTimeout(timer);
  }, [unsaved, responseDraft, saving, closing, error]);
  async function go(step: 1 | -1) {
    // Late words must not land in the next question.
    if (speechRecognition.current) { speechRecognition.current.onresult = null; speechRecognition.current.stop(); }
    if (await saveResponse()) setIndex(i => i + step);
  }
  function toggleDictation() {
    if (speechRecognition.current) { speechRecognition.current.stop(); speechRecognition.current = null; setDictating(false); return; }
    const recognition = beginSpeechInput((text) => setResponseDraft((current) => `${current}${current.trim() ? " " : ""}${text}`), () => { speechRecognition.current = null; setDictating(false); });
    if (!recognition) { setError(new Error("Voice input is not available in this browser. You can type your answer instead.")); return; }
    speechRecognition.current = recognition;
    setDictating(true);
  }
  async function submit() {
    if (active.current || pending || !window.confirm("Submit your answers?")) return;
    const latest = await saveResponse();
    if (!latest) return;
    active.current = true; setSubmitting(true);
    try { await quizApi().submit(detail.quiz.id, latest.revision); refresh(); } catch (e) { setError(e); } finally { active.current = false; setSubmitting(false); }
  }
  if (attempt.submitted_at) return <QuizResults detail={{ ...detail, attempt }} />;
  const qu = detail.questions[index];
  if (!qu) return null;
  const disabled = saving || submitting || !seconds;
  const answered = detail.questions.reduce((n, question, i) => {
    const answeredHere = ["written", "fill_blank", "oral"].includes(question.type ?? "mcq")
      ? displayResponse(attempt, i).trim().length > 0
      : displaySelection(attempt, i) !== undefined;
    return n + (answeredHere ? 1 : 0);
  }, 0);
  const questionType = qu.type ?? "mcq";
  const flagLabel = formatQuizFlagLabel(flags, flagPending);
  const submitButton = (variant: "primary" | "ghost") => (
    <Button variant={variant} disabled={disabled || Boolean(pending)} loading={submitting} onClick={() => void submit()}>Submit quiz</Button>
  );
  return (
    <>
      <QuizIntegrityGuard attemptId={attempt.id} active={seconds > 0} onFlagsChange={onFlagsChange} />
      <ScreenActions><span className={`stage-timer${seconds < 60 ? " is-low" : ""}`} role="timer" aria-label="Time remaining">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></ScreenActions>
      <StageProgress value={answered} max={detail.questions.length} label="Questions answered" />
      <section className="stage" aria-label="Quiz attempt">
        <div className="flex flex-wrap justify-between gap-x-3" role="status">
          <p className="stage-count">Question {index + 1} of {detail.questions.length}</p>
          <p className="text-ink-muted">{flagLabel ? <span className="text-warning">{flagLabel}</span> : `Attempt ${attempt.attempt_number} of ${detail.quiz.max_attempts}`}</p>
        </div>
        <Failure error={error ? new Error(lecturerQuizError(error)) : null} />
        {!seconds && <p role="alert">Time is up. Refresh to see your result.</p>}
        {questionType === "mcq" ? (
          <QuestionOptions
            name={`q-${index}`}
            legend={<span className="question-prompt whitespace-pre-wrap"><MathText text={qu.prompt} /></span>}
            options={(qu.options ?? []).map((body, n) => ({ id: String(n), label: String.fromCharCode(65 + n), body }))}
            value={String((pending?.question === index ? pending.option : displaySelection(attempt, index)) ?? "")}
            onChange={value => void save({ question: index, option: Number(value) })}
            disabled={disabled}
          />
        ) : (
          <fieldset disabled={submitting || !seconds} className="flex flex-col gap-3">
            <legend className="mb-4"><span className="question-prompt whitespace-pre-wrap"><MathText text={qu.prompt} /></span></legend>
            <Textarea className="min-h-36" maxLength={12000} value={responseDraft} onChange={(event) => setResponseDraft(event.target.value)} placeholder={questionType === "fill_blank" ? "Type the missing answer" : "Write your answer"} aria-label="Your answer" />
            {questionType === "oral" ? <div className="flex flex-wrap items-center gap-3"><Button type="button" variant="outline" size="sm" onClick={toggleDictation}>{dictating ? "Stop speaking" : "Speak answer"}</Button><span className="text-ink-muted">Your words are typed here as you speak.</span></div> : null}
          </fieldset>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ink-muted" role="status">{saving ? "Saving answer…" : unsaved ? "Your answer saves by itself." : `${typed && savedResponse.trim() ? "Answer saved. " : ""}${answered} of ${detail.questions.length} answered`}</p>
          {index === detail.questions.length - 1 ? null : submitButton("ghost")}
        </div>
      </section>
      <FooterBar>
        <Button variant="outline" disabled={!index || disabled} onClick={() => void go(-1)}>Previous</Button>
        {index === detail.questions.length - 1 ? submitButton("primary") : <Button disabled={disabled} onClick={() => void go(1)}>Next</Button>}
      </FooterBar>
    </>
  );
}
