/** Ring that fills with the score. */
export function ScoreRing({ value, max, tone = "good" }: { value: number; max: number; tone?: "good" | "low" }) {
  const share = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="score-ring" data-result={tone} role="img" aria-label={`${value} of ${max} correct`}>
      <svg viewBox="0 0 150 150" aria-hidden="true">
        <circle cx="75" cy="75" r="67" pathLength="1" className="score-ring-track" />
        {share > 0 ? <circle cx="75" cy="75" r="67" pathLength="1" className="score-ring-value" strokeDasharray={`${share} 1`} /> : null}
      </svg>
      <span><strong>{value}</strong><small>of {max}</small></span>
    </div>
  );
}
