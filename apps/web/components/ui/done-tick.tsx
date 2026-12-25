import "./done-tick.css";

/** Green tick that draws itself with short rays around it. Stands still for people who turn motion off. */
export function DoneTick() {
  return (
    <svg className="done-tick" viewBox="0 0 184 184" width="184" height="184" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => <line key={index} className="done-tick-ray" x1="92" y1="6" x2="92" y2="22" transform={`rotate(${index * 45} 92 92)`} stroke={index % 2 ? "var(--color-brand-fill)" : "#ff922b"} strokeWidth="7" strokeLinecap="round" style={{ animationDelay: `${520 + index * 25}ms` }} />)}
      <circle className="done-tick-disc" cx="92" cy="92" r="62" fill="var(--color-success-fill)" />
      <path className="done-tick-mark" d="M66 94l18 18 36-38" pathLength="1" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
