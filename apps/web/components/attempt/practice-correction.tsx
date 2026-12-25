"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useSemmsApi } from "@semms/api/react";
import { courseNoteHref, solutionLines, type PracticeCorrection as Correction } from "@semms/core";
import { MathText } from "@/components/math/math-text";
import { ReportDialog } from "@/components/report-dialog";
import { SolutionWalkthrough } from "@/components/math/solution-walkthrough";
import type { StudyReport } from "@/lib/shared-study";

/**
 * Teaches from an answer: why the learner's choice is wrong, why the right one is right, then the
 * remaining options. Each part appears only when it has been written, so partly explained questions still help.
 */
export function PracticeCorrection({ correction, options = [], correctOptionId, selectedOptionId, showUnanswered = false, showMissing = true, report }: {
  correction: Correction;
  options?: readonly { id: string; body: string }[];
  correctOptionId?: string | null;
  selectedOptionId?: string | null;
  showUnanswered?: boolean;
  /** Say so when nothing has been written. Turn off when the solution is shown elsewhere on the page. */
  showMissing?: boolean;
  /** Lets a signed-in student say the explanation is wrong. Admins see it with their other reports. */
  report?: StudyReport;
}) {
  const reasonFor = (id: string) => correction.option_explanations?.[id]?.trim() || null;
  const lettered = options.map((option, index) => ({ ...option, letter: String.fromCharCode(65 + index), reason: reasonFor(option.id) }));
  const right = lettered.find(option => option.id === correctOptionId);
  const picked = right ? lettered.find(option => option.id === selectedOptionId && option.id !== right.id) : undefined;
  const others = right ? lettered.filter(option => option !== right && option !== picked && option.reason) : [];
  const general = correction.explanation?.trim() || null;
  const hasSteps = solutionLines(general, correction.steps).length > 0;
  // Short answers are named outright; long ones go by their letter to keep the heading to one line.
  const named = (option: { letter: string; body: string }) => option.body.length <= 40 ? <>“<MathText text={option.body} />”</> : option.letter;
  const rightTitle = right ? <span>Why {named(right)} is right</span> : null;
  const explained = Boolean(general || hasSteps || right?.reason || picked?.reason || others.length);

  return <div className="teach">
    {showUnanswered && !selectedOptionId ? <p className="text-sm text-ink-muted">Not answered</p> : null}
    {picked?.reason ? <Reason kind="wrong" title={<span>Why {named(picked)} is wrong</span>} text={picked.reason} /> : null}
    {right?.reason ? <Reason kind="right" title={rightTitle} text={right.reason} /> : null}
    {hasSteps
      ? <SolutionWalkthrough explanation={general} steps={correction.steps} />
      : general && right && !right.reason
        ? <Reason kind="right" title={rightTitle} text={general} />
        : general && general !== right?.reason
          ? <SolutionWalkthrough explanation={general} title={right ? "More on this" : undefined} />
          : null}
    {others.length ? <section>
      <p className="teach-title">{picked ? "The other options" : "Why the others are wrong"}</p>
      <ul className="teach-others">
        {others.map(option => <li key={option.id}>
          <p className="font-semibold"><span>{option.letter}. </span><MathText text={option.body} /></p>
          <p><MathText text={option.reason!} /></p>
        </li>)}
      </ul>
    </section> : null}
    {!explained && right && showMissing ? <p className="text-ink-muted">This question doesn&apos;t have an explanation yet.</p> : null}
    {correction.note_references?.length ? <CorrectionNotes references={correction.note_references} /> : null}
    {report && explained ? <ReportDialog
      {...report}
      reference={["Explanation", report.reference].filter(Boolean).join(", ")}
      triggerLabel="This explanation is wrong"
      title="What is wrong with this explanation?"
      aboutExplanation
    /> : null}
  </div>;
}

function Reason({ kind, title, text }: { kind: "right" | "wrong"; title: ReactNode; text: string }) {
  const Icon = kind === "right" ? CheckCircle2 : XCircle;
  return <section>
    <p className="teach-title" data-kind={kind}><Icon className="size-4 shrink-0" aria-hidden />{title}</p>
    <p className="whitespace-pre-line"><MathText text={text} /></p>
  </section>;
}

function CorrectionNotes({ references }: { references: NonNullable<Correction["note_references"]> }) {
  const api = useSemmsApi();
  const notes = useQuery({
    queryKey: ["semms", "correction-notes", references],
    queryFn: () => api.resolvePracticeNotes(references),
    enabled: references.length > 0,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  return <>
    {!notes.isError && !notes.isFetching && references.length > 0 && notes.data?.notes.map(note => <a key={`${note.lesson_version_id}:${note.section_id}`} className="text-sm font-semibold text-brand-primary underline" href={courseNoteHref(note)} target="_blank" rel="noopener noreferrer">
      Read more in course notes: {note.lesson_title}, {note.section_title}<span className="sr-only"> (opens in a new tab)</span>
    </a>)}
  </>;
}
