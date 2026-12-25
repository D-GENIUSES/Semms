import type { ReactNode } from "react";
import type { PuzzleGame } from "@semms/core";
import "./game-icon.css";

const seeds = (x: number, y: number, count: number) => [[0, 0], [-4, 2.5], [4, 2], [-1, -4.5], [1, 5]].slice(0, count).map(([dx, dy], i) => (
  <ellipse key={`${x}-${y}-${i}`} cx={x + dx!} cy={y + dy!} rx="2.7" ry="2.2" fill="var(--game-seed)" transform={`rotate(${i * 50} ${x + dx!} ${y + dy!})`} />
));

/** Each picture is a close-up of that game's own board, in flat colours. */
const pictures: Record<PuzzleGame | "battle", ReactNode> = {
  battle: <>
    <path d="M0 0h64v64H0z" fill="var(--game-blue)" />
    <path d="M44 0h20v64H20z" fill="var(--game-orange)" />
    <path d="M38 5 15 36h14l-5 23 25-33H34z" fill="var(--game-paper)" />
  </>,
  pairs: <>
    <path d="M0 0h64v64H0z" fill="var(--game-green)" />
    <g transform="rotate(-10 20 36)"><rect x="6" y="13" width="28" height="40" rx="4" fill="var(--game-green-dark)" /><path d="m20 24 7 9-7 9-7-9z" fill="var(--game-green)" /></g>
    <g transform="rotate(9 42 36)"><rect x="28" y="14" width="28" height="40" rx="4" fill="var(--game-paper)" /><path d="m42 23 3.4 7.2 7.8 1-5.7 5.5 1.4 7.8-6.9-3.8-6.9 3.8 1.4-7.8-5.7-5.5 7.8-1z" fill="var(--game-red)" /></g>
  </>,
  arrows: <>
    <path d="M0 0h64v64H0z" fill="var(--game-yellow)" />
    <g fill="none" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M12 53V33h20V13" stroke="var(--game-char)" />
      <path d="m22 21 10-10 10 10" stroke="var(--game-char)" />
      <path d="M29 51h22V31" stroke="var(--game-paper)" />
      <path d="m44 37 7-7 7 7" stroke="var(--game-paper)" />
    </g>
  </>,
  ayo: <>
    <path d="M0 0h64v64H0z" fill="var(--game-wood)" />
    <path d="M0 30.5h64v3H0z" fill="var(--game-wood-dark)" />
    {[-1, 21, 43, 65].flatMap(x => [15, 49].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="9.6" fill="var(--game-wood-dark)" />))}
    {seeds(21, 15, 3)}{seeds(43, 15, 5)}{seeds(21, 49, 5)}{seeds(43, 49, 2)}
  </>,
  pour: <>
    <path d="M0 0h64v64H0z" fill="var(--game-teal)" />
    {[[9, ["--game-yellow", "--game-red", "--game-yellow"]], [36, ["--game-red", "--game-red"]]].map(([x, layers]) => <g key={x as number}>
      <path d={`M${x} 9h19v36a9.5 9.5 0 0 1-19 0z`} fill="var(--game-paper)" />
      {(layers as string[]).map((colour, i) => i === 0
        ? <path key={i} d={`M${(x as number) + 3} 42h13v3a6.5 6.5 0 0 1-13 0z`} fill={`var(${colour})`} />
        : <path key={i} d={`M${(x as number) + 3} ${42 - i * 10}h13v10.4h-13z`} fill={`var(${colour})`} />)}
      <rect x={(x as number) - 3} y="7" width="25" height="5" rx="2.5" fill="var(--game-paper)" />
    </g>)}
  </>,
  lights: <>
    <path d="M0 0h64v64H0z" fill="var(--game-brick)" />
    {[[8, 9, 1], [35, 9, 0], [8, 37, 0], [35, 37, 1]].map(([x, y, on]) => <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="21" height="19" rx="1.5" fill={on ? "var(--game-lit)" : "var(--game-char)"} />
      <path d={`M${x! + 10.5} ${y}v19M${x} ${y! + 9.5}h21`} stroke="var(--game-brick)" strokeWidth="2" />
      <path d={`M${x! - 2} ${y! + 20.5}h25`} stroke="var(--game-brick-dark)" strokeWidth="3" />
    </g>)}
  </>,
  words: <>
    <path d="M0 0h64v64H0z" fill="var(--game-sand)" />
    <path d="M12 13 52 52" stroke="var(--game-orange)" strokeWidth="17" strokeLinecap="round" />
    <g className="game-icon-letters" fill="var(--game-char)">
      {[["F", 12, 13], ["E", 32, 13], ["T", 52, 13], ["K", 12, 32.5], ["U", 32, 32.5], ["A", 52, 32.5], ["O", 12, 52], ["S", 32, 52], ["N", 52, 52]].map(([letter, x, y]) => <text key={`${x}-${y}`} x={x} y={y} dy=".36em" fill={x === 12 && y === 13 || x === 32 && y === 32.5 || x === 52 && y === 52 ? "var(--game-paper)" : undefined}>{letter}</text>)}
    </g>
  </>,
  target: <>
    <path d="M0 0h64v64H0z" fill="var(--game-pink)" />
    <rect x="7" y="8" width="25" height="25" rx="4" fill="var(--game-paper)" />
    <rect x="32" y="31" width="25" height="25" rx="4" fill="var(--game-char)" />
    <g className="game-icon-numbers"><text x="19.5" y="20.5" dy=".36em" fill="var(--game-char)">6</text><text x="44.5" y="43.5" dy=".36em" fill="var(--game-paper)">4</text></g>
    <path d="m40 13 11 11m0-11L40 24M13 40h13M13 47h13" stroke="var(--game-paper)" strokeWidth="4" strokeLinecap="round" />
  </>,
};

export function GameIcon({ game, size = "md" }: { game: PuzzleGame | "battle"; size?: "sm" | "md" | "lg" }) {
  return <span className="game-icon" data-size={size} aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false">{pictures[game]}</svg></span>;
}
