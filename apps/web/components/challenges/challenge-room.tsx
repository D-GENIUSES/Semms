"use client";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { formatDateTime } from "@semms/core";
import type { ChallengeDetail } from "@semms/core";
import { MathText } from "@/components/math/math-text";
import { QuestionOptions } from "@/components/attempt/question-options";
import { StageProgress } from "@/components/shell/focus-shell";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { LoadingState } from "@/components/ui/states";
import { ChallengeEditor } from "./challenge-editor";
import { api, CourseRoster, Failure, QuestionReview, useChallengeClock } from "./course-challenges";
export function ChallengeRoom({ id }: { id: string }) {
  const [actionError, setActionError] = useState<unknown>(null), [busy, setBusy] = useState(false);
  const query = useQuery({ staleTime: 0, queryKey: ["challenge", id], queryFn: () => api().detail(id), refetchInterval: busy ? false : 10000 });
  async function act(action: () => Promise<unknown>) { setBusy(true); setActionError(null); try { await action(); await query.refetch(); } catch (e) { setActionError(e); } finally { setBusy(false); } }
  if (!query.data) return <><Failure error={query.error} retry={() => void query.refetch()} />{query.isPending ? <LoadingState label="Loading challenge…" /> : null}</>;
  const d = query.data, c = d.challenge;
  if (d.teacher && c.state === "draft") return <ChallengeEditor key={c.id} offering={c.offering_id} initial={d} classroomId={c.classroom_id} />;
  const challengesHref = c.classroom_id
    ? `${d.teacher ? "/lecturer" : ""}/classrooms/${c.classroom_id}`
    : d.teacher
    ? `/lecturer/courses/${c.offering_id}/challenges`
    : `/courses/${c.offering_id}/challenges`;
  const running = Boolean(d.attempt && !d.attempt.submitted_at && c.state === "active" && !d.teacher);
  const schedule = [c.starts_at, c.ends_at].map(value => value ? formatDateTime(value) : "Not set");
  return <Screen narrow={!d.teacher}>
    <ScreenBar title={c.title} back={challengesHref} />
    <Failure error={actionError || query.error} retry={() => { setActionError(null); void query.refetch(); }} />
    {running ? <ChallengeAttemptView key={id} detail={d} refresh={() => void query.refetch()} /> : <>
      <Group title={<span className="capitalize">{c.state}</span>}>
        <dl className="stat-strip">
          <div><dt>questions</dt><dd>{c.question_count}</dd></div>
          <div><dt>minutes</dt><dd>{c.duration_minutes}</dd></div>
        </dl>
        <Row className="detail-row" title="Opens" trail={<RowValue>{schedule[0]}</RowValue>} />
        <Row className="detail-row" title="Closes" trail={<RowValue>{schedule[1]}</RowValue>} />
        {c.instructions ? <p className="group-note whitespace-pre-wrap border-t border-line pt-4">{c.instructions}</p> : null}
      </Group>
      {c.state === "cancelled" ? <p role="status" className="screen-note">This challenge was cancelled. There is no ranking.</p> : <>
        {c.state === "upcoming" ? <p role="status" className="screen-note">The challenge opens by itself at the time above.</p> : null}
        {d.teacher ? <>
          {c.state === "upcoming" || c.state === "active" ? <div className="screen-note"><Button disabled={busy} variant="danger-outline" onClick={() => { if (window.confirm("Cancel this challenge for everyone? No ranking will be produced.")) void act(() => api().cancel(id)); }}>Cancel challenge</Button></div> : null}
          <CourseRoster offering={c.offering_id} challenge={id} />
        </> : <>
          {c.state === "active" && !d.attempt ? <>
            <Group title="How it works" padded><ul className="rule-list"><li>You get one attempt.</li><li>Ranking uses correct answers, then time from the common start. Joining late does not reset the timer.</li><li>If you are hidden from leaderboards, classmates see a different name. Your lecturer still sees yours.</li></ul></Group>
            <FooterBar><Button loading={busy} onClick={() => void act(() => api().join(id))}>Join challenge</Button></FooterBar>
          </> : null}
          {c.state === "active" && d.attempt ? <CenterStage><span className="stage-icon"><Check size={38} strokeWidth={2} aria-hidden /></span><h2>Answers sent</h2><p role="status">Results and ranking show here when the challenge closes.</p></CenterStage> : null}
          {c.state === "finished" ? <>{d.attempt ? <QuestionReview detail={d} /> : <p className="screen-note">You did not take part.</p>}<CourseRoster offering={c.offering_id} challenge={id} teacher={false} /></> : null}
        </>}
      </>}
    </>}
  </Screen>;
}
export function ChallengeAttemptView({ detail, refresh }: { detail: ChallengeDetail; refresh: () => void }) {
  const [attempt, setAttempt] = useState(detail.attempt!), [index, setIndex] = useState(0), [pending, setPending] = useState<{ question: number; option: number } | null>(null);
  const [error, setError] = useState<unknown>(null), [saving, setSaving] = useState(false), [submitting, setSubmitting] = useState(false);
  const active = useRef(false), mounted = useRef(true), seenEnd = useRef(false);
  const now = useChallengeClock(detail.server_time);
  const seconds = Math.max(0, Math.ceil((Date.parse(detail.challenge.ends_at!) - now) / 1000));
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (!active.current) setAttempt(current => detail.attempt!.revision >= current.revision ? detail.attempt! : current); }, [detail.attempt]);
  useEffect(() => { if (seconds === 0 && !seenEnd.current) { seenEnd.current = true; refresh(); } }, [seconds, refresh]);
  useEffect(() => { if (!pending) return; const guard = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener("beforeunload", guard); return () => window.removeEventListener("beforeunload", guard); }, [pending]);
  async function save(choice: { question: number; option: number }) {
    if (active.current || !seconds) return;
    active.current = true; setPending(choice); setSaving(true); setError(null);
    try {
      const result = await api().answer(detail.challenge.id, choice.question, choice.option, attempt.revision);
      if (mounted.current) { setAttempt(result.attempt!); setPending(null); }
    } catch (e) { if (mounted.current) setError(e); }
    finally { active.current = false; if (mounted.current) setSaving(false); }
  }
  async function reload() {
    if (active.current) return;
    active.current = true; setSaving(true);
    try { const result = await api().detail(detail.challenge.id); setAttempt(result.attempt!); setPending(null); setError(null); refresh(); } catch (e) { setError(e); } finally { active.current = false; setSaving(false); }
  }
  async function submit() {
    if (active.current || pending || !window.confirm("Submit your answers? You cannot change them afterwards.")) return;
    active.current = true; setSubmitting(true); setError(null);
    try { const result = await api().submit(detail.challenge.id, attempt.revision); setAttempt(result.attempt!); refresh(); } catch (e) { setError(e); } finally { active.current = false; setSubmitting(false); }
  }
  if (attempt.submitted_at) return <CenterStage><span className="stage-icon"><Check size={38} strokeWidth={2} aria-hidden /></span><h2>Answers sent</h2><p role="status">Results and ranking show here when the challenge closes.</p></CenterStage>;
  const q = detail.questions[index];
  if (!q) return null;
  const disabled = saving || submitting || !seconds;
  const last = index === detail.questions.length - 1;
  return <>
    <ScreenActions><span className={`stage-timer${seconds < 60 ? " is-low" : ""}`} role="timer" aria-label="Time remaining">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span></ScreenActions>
    <StageProgress value={Object.keys(attempt.answers).length} max={detail.questions.length} label="Questions answered" />
    <section className="stage" aria-label="Challenge attempt">
      <p className="stage-count">Question {index + 1} of {detail.questions.length}</p>
      <Failure error={error} />
      {error ? <div className="flex flex-wrap gap-2">{pending && seconds > 0 ? <Button disabled={disabled} onClick={() => void save(pending)}>Retry saving answer</Button> : null}<Button disabled={disabled} variant="outline" onClick={() => void reload()}>Reload saved answers</Button></div> : null}
      {!seconds ? <p role="alert">Time is up. Only answers saved before closing count. Refresh to view results.</p> : null}
      <QuestionOptions
        name={`question-${index}`}
        legend={<span className="question-prompt whitespace-pre-wrap"><MathText text={q.prompt} /></span>}
        options={q.options.map((body, n) => ({ id: String(n), label: String.fromCharCode(65 + n), body }))}
        value={String((pending?.question === index ? pending.option : attempt.answers[String(index)]) ?? "")}
        onChange={value => void save({ question: index, option: Number(value) })}
        disabled={disabled || Boolean(pending && error)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-ink-muted">{saving ? "Saving answer…" : pending ? "Answer not saved. Retry before the challenge closes." : `${Object.keys(attempt.answers).length} of ${detail.questions.length} answered. All saved.`}</p>
        {last ? null : <button type="button" className="text-action" disabled={disabled || Boolean(pending)} onClick={() => void submit()}>Submit now</button>}
      </div>
    </section>
    <FooterBar>
      <Button variant="outline" disabled={!index || disabled || Boolean(pending)} onClick={() => setIndex(i => i - 1)}>Previous</Button>
      {last ? <Button disabled={disabled || Boolean(pending)} loading={submitting} onClick={() => void submit()}>Submit answers</Button>
        : <Button disabled={disabled || Boolean(pending)} onClick={() => setIndex(i => i + 1)}>Next</Button>}
    </FooterBar>
  </>;
}
