import { MathText } from "@/components/math/math-text";
import { forwardRef } from "react";

/** Rendered inside the options <legend>; the heading receives focus when moving between questions. */
export const QuestionLegend = forwardRef<HTMLHeadingElement, { position: number; total: number; prompt: string }>(
  function QuestionLegend({ position, total, prompt }, ref) {
    return (
      <>
        <h2 ref={ref} tabIndex={-1} className="question-count">
          Question {position} of {total}
        </h2>
        <span className="question-prompt"><MathText text={prompt} /></span>
      </>
    );
  },
);
