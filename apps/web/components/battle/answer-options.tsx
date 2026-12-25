"use client";

import { MathText } from "@/components/math/math-text";

import type { BattleCurrentQuestion } from "@semms/api";

export function BattleAnswerOptions({ question, selected, disabled, received, onSelect }: {
  question: BattleCurrentQuestion;
  selected: string | null;
  disabled: boolean;
  received: boolean;
  onSelect: (id: string) => void;
  labelledBy?: string;
}) {
  const worked = question.answer_format === "worked_solution";
  return (
    <fieldset disabled={disabled} className="answers" aria-describedby={disabled && !received ? "battle-answer-phase" : undefined}>
      <legend className="question-prompt"><MathText text={question.prompt} /></legend>
      <p id="battle-answer-phase" className="sr-only">{received ? "Answer received" : disabled ? "Answers are locked during reading or after the deadline." : "Choose an answer, then lock it in."}</p>
      {worked ? <p className="text-ink-muted">Choose the correct calculation and final answer.</p> : null}
      {question.options.map((option, index) => {
        const checked = selected === option.id;
        const id = `battle-${question.position}-${option.id}`;
        return (
          <div key={option.id} className="relative">
            <input id={id} type="radio" name={`battle-q-${question.position}`} value={option.id} checked={checked} onChange={() => onSelect(option.id)} className="sr-only" />
            <label htmlFor={id} className="answer" data-state={checked ? "picked" : undefined}>
              <span className="answer-letter" aria-hidden>{String.fromCharCode(65 + index)}</span>
              <span className="answer-text">
                {worked && option.steps?.length ? option.steps.map((step, i) => <span key={i} className="block text-ink-muted"><MathText text={step} /></span>) : null}
                <span className={worked ? "mt-2 block font-semibold" : undefined}><MathText text={option.body} /></span>
                {checked ? <span className="sr-only">{received ? " (answer received)" : " (selected)"}</span> : null}
              </span>
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
