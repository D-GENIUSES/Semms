import { Check, X } from "lucide-react";
import { indexedCorrectionOptions } from "@semms/core";
import { MathText } from "@/components/math/math-text";
import type { StudyReport } from "@/lib/shared-study";
import { PracticeCorrection } from "./practice-correction";

/** Every option of a finished multiple-choice question, marked, with the reasons underneath. */
export function AnswerReview({ options, correct, selected, explanation, optionExplanations, report }: {
  options: readonly string[];
  correct?: number;
  /** Position of the learner's answer. Leave out when nobody answered, as in a lecturer's preview. */
  selected?: number;
  explanation?: string | null;
  optionExplanations?: Record<string, string>;
  report?: StudyReport;
}) {
  return <>
    <ul className="flex flex-col gap-2">
      {options.map((option, index) => {
        const right = index === correct;
        const wrong = index === selected && !right;
        return <li key={index} className="answer" data-state={right ? "right" : wrong ? "wrong" : undefined}>
          <span className="answer-letter" aria-hidden>{right ? <Check size={17} strokeWidth={3} /> : wrong ? <X size={17} strokeWidth={3} /> : String.fromCharCode(65 + index)}</span>
          <span className="answer-text">
            <MathText text={option} />
            {right ? <span className="sr-only"> (correct answer)</span> : null}
          </span>
          {index === selected ? <span className="answer-tag">Your answer</span> : null}
        </li>;
      })}
    </ul>
    <div className="why-box">
      <PracticeCorrection
        correction={{ explanation, option_explanations: optionExplanations }}
        options={indexedCorrectionOptions(options)}
        correctOptionId={correct === undefined ? null : String(correct)}
        selectedOptionId={selected === undefined ? null : String(selected)}
        report={report}
      />
    </div>
  </>;
}
