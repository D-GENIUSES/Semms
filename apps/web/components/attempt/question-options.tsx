"use client";

import { MathText } from "@/components/math/math-text";

import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import type { AttemptOption } from "@semms/api";

/**
 * Single-choice options as a native radio group. `reveal` highlights the correct option and the
 * learner's wrong choice with icon + text (never colour alone).
 */
export function QuestionOptions({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  reveal,
}: {
  name: string;
  legend: ReactNode;
  options: AttemptOption[];
  value: string | null;
  onChange: (optionId: string) => void;
  disabled?: boolean;
  reveal?: { correctOptionId: string } | null;
}) {
  return (
    <fieldset className="answers" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map((o, i) => {
        const id = `${name}-${o.id}`;
        const checked = value === o.id;
        const isCorrect = reveal ? o.id === reveal.correctOptionId : false;
        const isWrongChoice = reveal ? checked && !isCorrect : false;
        return (
          <div key={o.id} className="relative">
            <input
              type="radio"
              id={id}
              name={name}
              value={o.id}
              checked={checked}
              onChange={() => onChange(o.id)}
              className="peer sr-only"
            />
            <label
              htmlFor={id}
              className="answer"
              data-state={isCorrect ? "right" : isWrongChoice ? "wrong" : checked ? "picked" : undefined}
            >
              <span aria-hidden className="answer-letter">
                {isCorrect ? <Check size={17} strokeWidth={3} /> : isWrongChoice ? <X size={17} strokeWidth={3} /> : String.fromCharCode(65 + i)}
              </span>
              <span className="answer-text">
                <MathText text={o.body} />
                {isCorrect ? <span className="sr-only"> (correct answer)</span> : isWrongChoice ? <span className="sr-only"> (your answer, wrong)</span> : null}
              </span>
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
