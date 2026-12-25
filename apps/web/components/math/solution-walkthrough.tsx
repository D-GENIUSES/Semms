import { solutionLines } from "@semms/core";
import { MathText } from "./math-text";

export function SolutionWalkthrough({
  explanation,
  steps,
  title = "Why",
}: {
  explanation?: string | null;
  steps?: string[] | null;
  title?: string;
}) {
  const lines = solutionLines(explanation, steps);
  if (lines.length) {
    return (
      <div>
        <p className="font-semibold">How it works</p>
        <ol className="mt-2 flex list-decimal flex-col gap-3 pl-5">
          {lines.map((step, index) => (
            <li key={index} className="min-w-0">
              <MathText text={step} />
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (!explanation?.trim()) return null;
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 whitespace-pre-line leading-relaxed">
        <MathText text={explanation} />
      </p>
    </div>
  );
}
