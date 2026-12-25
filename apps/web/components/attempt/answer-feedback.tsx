import { PracticeCorrection } from "./practice-correction";
import type { PracticeCorrection as Correction } from "@semms/core";
import type { StudyReport } from "@/lib/shared-study";
import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function CorrectnessBadge({ correct }: { correct: boolean }) {
  return correct ? (
    <Badge tone="success">
      <CheckCircle2 className="size-3.5" aria-hidden /> Correct
    </Badge>
  ) : (
    <Badge tone="danger">
      <XCircle className="size-3.5" aria-hidden /> Incorrect
    </Badge>
  );
}

export function AnswerFeedback({
  correct,
  explanation,
  steps,
  className,
  animate = false, correction, options, correctOptionId, selectedOptionId, report,
}: {
  correct: boolean;
  explanation: string | null | undefined;
  steps?: string[] | null;
  className?: string;
  animate?: boolean;
  correction?: Correction;
  options?: { id: string; body: string }[];
  correctOptionId?: string | null;
  selectedOptionId?: string | null;
  report?: StudyReport;
}) {
  return (
    <div className={cn("feedback-sheet", className)} data-result={correct ? "right" : "wrong"}>
      <p className="feedback-title">
        {correct ? <span className={animate ? "answer-correct-tick" : undefined} aria-hidden><CheckCircle2 className="size-5" /></span> : null}
        {correct ? "Correct" : "Not quite"}
      </p>
      <PracticeCorrection correction={correction ?? { explanation, steps }} options={options} correctOptionId={correctOptionId} selectedOptionId={selectedOptionId} report={report} />
    </div>
  );
}
