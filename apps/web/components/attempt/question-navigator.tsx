"use client";

import { ANSWER_STATUS, type AnswerStatus } from "./answer-status";

/** Every question at a glance: filled when answered, amber when the answer has not reached the server. */
export function QuestionNavigator({ statuses, current, onSelect }: { statuses: AnswerStatus[]; current: number; onSelect: (index: number) => void }) {
  return (
    <nav aria-label="Questions" className="question-map">
      <ol>
        {statuses.map((status, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              data-status={status}
              aria-current={i === current ? "step" : undefined}
              aria-label={`Question ${i + 1}: ${ANSWER_STATUS[status].label}`}
              title={ANSWER_STATUS[status].label}
            >{i + 1}</button>
          </li>
        ))}
      </ol>
      <ul className="question-key" aria-label="Status key">
        <li data-status="saved">Answered</li>
        <li data-status="not_answered">Not answered</li>
        {statuses.includes("unsaved") ? <li data-status="unsaved">Not saved</li> : null}
      </ul>
    </nav>
  );
}
