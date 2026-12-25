"use client";
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { ayoLegal, ayoPlay, ayoReply, canUndo, calculate, OPERATIONS, puzzleReward, replayAyo, replayLights, replayPour, replayTarget, replayWords, solveLights, solvePour, solveTarget, targetMove, UNDO, type AyoFrame, type BoardGame, type PuzzleLevel } from "@semms/core";
import { Button } from "@/components/ui/button";
import { DoneTick } from "@/components/ui/done-tick";
import { FooterBar } from "@/components/ui/list";
import { EndTimer, Moves, type BoardProps } from "./board-parts";
import { GameIcon } from "./game-icon";
import { loadGameSounds, playGameSound, wakeGameSound } from "./game-sound";
import { PourBoard } from "./pour-board";
import "./board-games.css";

export const boardGameInfo: Record<BoardGame, { name: string; how: string[] }> = {
  ayo: { name: "Ayo", how: [
    "The six holes at the bottom are yours. Tap one to pick up its seeds and drop them one by one, to the right and round the board.",
    "If the last seed lands in a hole that has seeds, you pick those up and carry on.",
    "Your turn ends when the last seed lands in an empty hole. If that hole is yours, you win the seeds in the hole opposite.",
    "If the other side has no seeds left, you must pass some over when you can. First past 24 seeds wins.",
  ] },
  pour: { name: "Pour", how: [
    "Tap a tube, then tap the tube to pour it into.",
    "You can only pour on to the same colour or into an empty tube.",
    "Finish with one colour in each tube.",
  ] },
  lights: { name: "Lights on", how: [
    "Light has come back, but not in every room.",
    "Tap a window to switch it. The windows above, below and beside it switch too.",
    "Get every window lit.",
  ] },
  words: { name: "Word hunt", how: [
    "Each clue is the meaning of one hidden word.",
    "Drag across the word, or tap its first and last letters.",
    "Words can go across, down and, in later levels, diagonally or backwards.",
  ] },
  target: { name: "Target", how: [
    "Tap a number, then a sign, then another number to join them.",
    "Use every number once to make the target.",
    "Answers must stay whole and above zero.",
  ] },
};

type Hint = { at: number; cells: number[]; text: string };

function findHint(level: PuzzleLevel, moves: number[]): Omit<Hint, "at"> {
  const stuck = { cells: [], text: "There is no way to finish from here. Undo a step or two." };
  if (level.game === "lights") {
    const next = solveLights(level, replayLights(level, moves))?.[0];
    return next === undefined ? stuck : { cells: [next], text: "Try the marked window." };
  }
  if (level.game === "pour") {
    const next = solvePour(replayPour(level, moves))?.[0];
    return next === undefined ? stuck : { cells: [Math.floor(next / 16), next % 16], text: `Pour tube ${Math.floor(next / 16) + 1} into tube ${next % 16 + 1}.` };
  }
  if (level.game === "target") {
    const { numbers } = replayTarget(level, moves);
    const next = solveTarget(numbers, level.extra?.target ?? 0)?.[0];
    if (next === undefined) return stuck;
    const cells = [Math.floor(next / 32), Math.floor(next / 4) % 8];
    return { cells, text: `Try ${numbers[cells[0]!]} ${OPERATIONS[next % 4]} ${numbers[cells[1]!]}.` };
  }
  const found = replayWords(level, moves);
  const word = level.paths?.findIndex((_, i) => !found.includes(i)) ?? -1;
  return word < 0 ? stuck : { cells: [level.paths![word]![0]!], text: `The marked letter starts clue ${word + 1}.` };
}

export function BoardGamePlay({ level, moves, complete, play, restart, next, hasNext, best, saved, problem, sync, onResult }: {
  level: PuzzleLevel; moves: number[]; complete: boolean; play: (move: number) => boolean; restart: () => void; next: () => void; hasNext: boolean; best?: number; saved: boolean; problem: string; sync?: () => void; onResult: () => void;
}) {
  const game = level.game as BoardGame;
  const ayo = game === "ayo" ? replayAyo(level, moves) : null;
  const over = complete || Boolean(ayo?.over);
  const [result, setResult] = useState(over);
  const [hint, setHint] = useState<Hint>();
  const current = hint?.at === moves.length ? hint : undefined;
  const board: BoardProps = { level, moves, play, locked: over, hint: current?.cells ?? [] };
  const finished = () => { setResult(true); onResult(); };

  return <>
    <section className="stage pairs-stage board-stage" data-game={game}>
      {over && result ? <div className="pairs-message">
        {complete ? <DoneTick /> : <GameIcon game={game} size="lg" />}
        <h2>{complete ? winTitle(level, moves) : ayo!.stores[0] === ayo!.stores[1] ? "It ended level" : "The computer won this one"}</h2>
        {ayo ? <p>You have {ayo.stores[0]} seeds and the computer has {ayo.stores[1]}.</p> : null}
        {complete ? <p>{puzzleReward(level)} XP the first time you clear this level. {saved ? "Your result is saved." : "Your result saves when you are online."}</p> : <p>Win with more seeds to clear this level.</p>}
      </div> : <>
        {game === "ayo" ? <AyoBoard {...board} onEnd={finished} /> : game === "pour" ? <PourBoard {...board} best={best} onEnd={finished} /> : <>
          {game === "lights" ? <LightsBoard {...board} best={best} /> : game === "target" ? <TargetBoard {...board} /> : <WordsBoard {...board} />}
          <EndTimer over={over} onEnd={finished} />
        </>}
      </>}
      <p className="pairs-status" role="status">{problem || current?.text}{sync ? <button type="button" className="text-action ml-3" onClick={sync}>Save now</button> : null}</p>
    </section>
    <FooterBar>
      {over && result ? <>
        <Button variant="outline" onClick={restart}>Play again</Button>
        {complete ? <Button onClick={next} disabled={!hasNext}>{hasNext ? "Next level" : "All levels complete"}</Button> : null}
      </> : <>
        <Button variant="outline" onClick={restart} disabled={!moves.length}>Restart</Button>
        {canUndo(game) ? <Button variant="outline" onClick={() => play(UNDO)} disabled={over || !undoable(moves)}>Undo</Button> : null}
        {game !== "ayo" ? <Button variant="outline" onClick={() => setHint({ at: moves.length, ...findHint(level, moves) })} disabled={over}>Hint</Button> : null}
      </>}
    </FooterBar>
  </>;
}

const undoable = (moves: number[]) => moves.reduce((depth, move) => depth + (move === UNDO ? -1 : 1), 0) > 0;
function winTitle(level: PuzzleLevel, moves: number[]) {
  switch (level.game) {
    case "lights": return "Up NEPA!";
    case "pour": return "All sorted";
    case "words": return "Every word found";
    case "target": return `You made ${level.extra?.target}`;
    default: return moves.length ? "You won" : "";
  }
}

/* Lights on */

function LightsBoard({ level, moves, play, locked, hint, best }: BoardProps & { best?: number }) {
  const lit = replayLights(level, moves);
  const on = lit.filter(Boolean).length;
  const [pressed, setPressed] = useState<number | null>(null);
  useEffect(() => { loadGameSounds("switch"); }, []);
  function press(index: number) {
    setPressed(index);
    if (play(index)) playGameSound("switch", { volume: 0.5, rate: lit[index] ? 0.88 : 1.05 });
  }
  /** The light spreads out from the window that was tapped, and runs up the building at the end. */
  const wait = (index: number) => locked ? (Math.floor((lit.length - 1 - index) / level.width) * 90) : pressed === null || pressed === index ? 0 : 70;
  return <>
    <div className="pairs-counts"><span>{on} of {lit.length} windows lit</span><Moves moves={moves} best={best} /></div>
    <div className="lights-house" data-won={locked || undefined} style={{ "--columns": level.width } as CSSProperties}>
      <span className="lights-roof" aria-hidden />
      <div className="lights-wall" role="group" aria-label="Windows">
        {lit.map((value, i) => <button key={i} type="button" className="lights-window" aria-pressed={Boolean(value)} data-hint={hint.includes(i) || undefined} disabled={locked} style={{ "--wait": `${wait(i)}ms` } as CSSProperties} aria-label={`Row ${Math.floor(i / level.width) + 1}, window ${i % level.width + 1}`} onClick={() => press(i)}><b aria-hidden /><i aria-hidden /></button>)}
      </div>
      <span className="lights-ground" aria-hidden><i /></span>
    </div>
  </>;
}

/* Target */

function TargetBoard({ level, moves, play, locked, hint }: BoardProps) {
  const [first, setFirst] = useState<number | null>(null);
  const [operation, setOperation] = useState<number | null>(null);
  const { numbers, steps } = replayTarget(level, moves);
  const goal = level.extra?.target ?? 0;
  const left = numbers.filter(n => n !== null);
  const [joining, setJoining] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { loadGameSounds("note", "found"); }, []);
  const chosen = first !== null && numbers[first] != null ? first : null;
  function tap(index: number) {
    if (joining) return;
    if (chosen === index) { setFirst(null); setOperation(null); return; }
    if (chosen === null || operation === null) { setFirst(index); playGameSound("note", { volume: 0.3, rate: 0.75 }); return; }
    const join = () => {
      const wins = left.length === 2 && calculate(numbers[chosen]!, operation, numbers[index]!) === goal;
      if (!play(targetMove(chosen, operation, index))) return;
      playGameSound(wins ? "found" : "note", { volume: 0.4, rate: wins ? 1 : 1.12 });
      setFirst(left.length > 2 ? index : null); setOperation(null);
    };
    const tiles = row.current?.children;
    const from = tiles?.[chosen];
    const to = tiles?.[index];
    const works = calculate(numbers[chosen]!, operation, numbers[index]!) !== null;
    if (!works) {
      to?.animate([{ transform: "none" }, { transform: "translateX(5px)" }, { transform: "translateX(-5px)" }, { transform: "none" }], 220);
      return join();
    }
    if (!from || !to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return join();
    // The first number slides over and lands on the second one.
    wakeGameSound();
    setJoining(true);
    const across = to.getBoundingClientRect().left - from.getBoundingClientRect().left;
    const slide = from.animate([{ transform: "none", zIndex: 2 }, { transform: `translate(${across / 2}px, -1.1rem) scale(1.06)`, zIndex: 2 }, { transform: `translate(${across}px, 0) scale(0.92)`, zIndex: 2 }], { duration: 300, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
    void slide.finished.then(() => { slide.cancel(); setJoining(false); join(); }).catch(() => {});
  }
  return <>
    <div className="target-goal"><span>Make</span><strong>{goal}</strong></div>
    <div ref={row} className="target-tiles" role="group" aria-label="Numbers">
      {numbers.map((value, i) => value === null ? <span key={i} className="target-gap" aria-hidden /> : <button key={`${i}-${value}`} type="button" className="target-tile" data-long={value > 999 || undefined} aria-pressed={chosen === i} data-hint={hint.includes(i) || undefined} data-win={locked || undefined} disabled={locked} onClick={() => tap(i)}>{value}</button>)}
    </div>
    <div className="target-signs" role="group" aria-label="Signs">
      {OPERATIONS.map((sign, i) => <button key={sign} type="button" aria-pressed={operation === i} disabled={locked || joining || chosen === null} aria-label={["Add", "Subtract", "Multiply", "Divide"][i]} onClick={() => setOperation(operation === i ? null : i)}>{sign}</button>)}
    </div>
    <ol className="target-steps">
      {steps.map((step, i) => <li key={i}>{step.a} {OPERATIONS[step.operation]} {step.b} = <strong>{step.value}</strong></li>)}
      {left.length === 1 && left[0] !== goal ? <li>That makes {left[0]}, not {goal}. Undo and try another way.</li> : null}
    </ol>
  </>;
}

/* Word hunt */

const letter = (value: number) => String.fromCharCode(65 + value);
const ribbons = ["amber", "teal", "pink", "green", "blue", "red"];

function WordsBoard({ level, moves, play, locked, hint }: BoardProps) {
  const [anchor, setAnchor] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [miss, setMiss] = useState(false);
  const pressed = useRef<number | null>(null);
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const width = level.width;
  const paths = level.paths ?? [];
  const found = replayWords(level, moves);
  useEffect(() => { loadGameSounds("note", "found"); }, []);
  /** Each extra letter in the line sounds one step higher. */
  const reach = (from: number, to: number) => Math.max(Math.abs(to % width - from % width), Math.abs(Math.floor(to / width) - Math.floor(from / width)));
  const scale = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5];
  const bounce = new Map((paths[found.at(-1) ?? -1] ?? []).map((cell, i) => [cell, i]));

  /** The nearest straight line from the first letter towards this one. */
  function straight(from: number, to: number) {
    const x = from % width, y = Math.floor(from / width);
    let dx = to % width - x, dy = Math.floor(to / width) - y;
    if (dx && dy && Math.abs(dx) !== Math.abs(dy)) {
      if (Math.abs(dx) >= 2 * Math.abs(dy)) dy = 0;
      else if (Math.abs(dy) >= 2 * Math.abs(dx)) dx = 0;
      else {
        const reach = Math.min(Math.abs(dx), Math.abs(dy));
        dx = Math.sign(dx) * reach; dy = Math.sign(dy) * reach;
      }
    }
    return (y + dy) * width + x + dx;
  }
  function check(from: number, to: number) {
    const word = paths.findIndex((path, i) => !found.includes(i) && (path[0] === from && path.at(-1) === to || path[0] === to && path.at(-1) === from));
    setAnchor(null); setEnd(null);
    if (word >= 0) { setMiss(false); if (play(word)) playGameSound("found", { volume: 0.45 }); }
    else setMiss(true);
  }
  function choose(index: number) {
    setMiss(false);
    if (anchor === null) { setAnchor(index); playGameSound("note", { volume: 0.25, rate: 0.75 }); }
    else if (anchor === index) setAnchor(null);
    else check(anchor, straight(anchor, index));
  }
  const cellAt = (event: PointerEvent) => {
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-letter]");
    return cell ? Number(cell.dataset.letter) : null;
  };
  function down(event: PointerEvent) {
    const cell = cellAt(event);
    if (locked || cell === null) return;
    pressed.current = cell;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function drag(event: PointerEvent) {
    const start = pressed.current;
    if (start === null) return;
    const cell = cellAt(event);
    if (cell === null) return;
    if (cell === start && end === null) return;
    const to = straight(start, cell);
    if (to === end) return;
    setMiss(false); setAnchor(start); setEnd(to);
    playGameSound("note", { volume: 0.25, rate: 0.75 * scale[reach(start, to)]! });
  }
  function up() {
    const start = pressed.current;
    pressed.current = null;
    if (start === null) return;
    if (end === null) choose(start);
    else if (end === start) { setAnchor(null); setEnd(null); }
    else check(start, end);
  }
  function keys(event: KeyboardEvent, index: number) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (!locked) choose(index); return; }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: width, ArrowUp: -width }[event.key];
    if (!step) return;
    event.preventDefault();
    cells.current[index + step]?.focus();
  }
  const line = (from: number, to: number) => `M${from % width + .5} ${Math.floor(from / width) + .5}L${to % width + .5} ${Math.floor(to / width) + .5}`;
  return <div className="words-game">
    <div className="words-main">
      <div className="pairs-counts"><strong>{level.extra?.title}</strong><span>{found.length} of {paths.length} found</span></div>
      <div className="words-grid" data-miss={miss || undefined} style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={() => { pressed.current = null; setAnchor(null); setEnd(null); }} onAnimationEnd={() => setMiss(false)}>
        <svg viewBox={`0 0 ${width} ${width}`} aria-hidden>
          {found.map(word => <path key={word} d={line(paths[word]![0]!, paths[word]!.at(-1)!)} style={{ stroke: `var(--color-tone-${ribbons[word % ribbons.length]})` }} data-new={word === found.at(-1) || undefined} className="words-ribbon" pathLength={1} />)}
        </svg>
        {anchor !== null ? <LiveRibbon key={anchor} from={anchor} to={end ?? anchor} width={width} /> : null}
        {level.cells.map((value, i) => <button key={i} ref={node => { cells.current[i] = node; }} type="button" data-letter={i} data-bounce={bounce.has(i) || undefined} style={{ "--wait": `${(bounce.get(i) ?? 0) * 45}ms` } as CSSProperties} data-hint={hint.includes(i) || undefined} tabIndex={i ? -1 : 0} aria-pressed={anchor === i} aria-label={`${letter(value)}, row ${Math.floor(i / width) + 1}, column ${i % width + 1}`} onKeyDown={event => keys(event, i)}>{letter(value)}</button>)}
      </div>
    </div>
    <ol className="words-clues">
      {level.extra?.clues?.map((clue, i) => {
        const word = paths[i]!.map(cell => letter(level.cells[cell]!)).join("");
        const done = found.includes(i);
        return <li key={i} data-done={done || undefined} data-tone={ribbons[i % ribbons.length]}><span>{clue}</span><strong>{done ? word : `${word.length} letters`}</strong></li>;
      })}
    </ol>
  </div>;
}

/** The line under the finger. It grows and shrinks smoothly instead of jumping from letter to letter. */
function LiveRibbon({ from, to, width }: { from: number; to: number; width: number }) {
  const dx = to % width - from % width, dy = Math.floor(to / width) - Math.floor(from / width);
  const cell = 100 / width;
  return <span className="words-live" aria-hidden style={{ left: `${(from % width + .1) * cell}%`, top: `${(Math.floor(from / width) + .1) * cell}%`, height: `${cell * .8}%`, width: `${(Math.hypot(dx, dy) + .8) * cell}%`, transform: `rotate(${Math.atan2(dy, dx)}rad)`, transformOrigin: `calc(${cell * .4}cqw) 50%` }} />;
}

/* Ayo */

/** Where the hand is, measured on the board. `flying` seeds are on their way to a player's pile. */
interface Hand { x: number; y: number; count: number; flying?: boolean }

function AyoBoard({ level, moves, play, locked, onEnd }: BoardProps & { onEnd: () => void }) {
  const [shown, setShown] = useState(moves.length);
  const [frame, setFrame] = useState<AyoFrame | null>(null);
  const [hand, setHand] = useState<Hand | null>(null);
  const [pace, setPace] = useState(200);
  const table = useRef<HTMLDivElement>(null);
  const settled = shown === moves.length;
  const state = replayAyo(level, moves);
  const resting = settled ? state : replayAyo(level, moves.slice(0, -1));
  const view = frame ?? { pits: resting.pits, stores: resting.stores, at: -1, hand: 0 };
  const computer = settled && state.turn === 1 && !state.over;
  const reply = useRef(play);
  useEffect(() => { reply.current = play; });
  useEffect(() => { loadGameSounds("seed", "found"); }, []);

  // The hand picks the seeds up, moves round the board and drops them one at a time.
  useEffect(() => {
    if (settled) return;
    const frames: AyoFrame[] = [];
    ayoPlay(replayAyo(level, moves.slice(0, -1)), moves.at(-1)!, frames);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = still ? 500 : Math.max(120, Math.min(260, 7500 / frames.length));
    const spot = (selector: string) => {
      const board = table.current?.getBoundingClientRect();
      const box = table.current?.querySelector(selector)?.getBoundingClientRect();
      return board && box ? { x: box.left + box.width / 2 - board.left, y: box.top + box.height / 2 - board.top } : { x: 0, y: 0 };
    };
    let at = still ? frames.length - 1 : 0;
    let timer: ReturnType<typeof setTimeout>;
    let seeds = 0;
    const next = () => {
      const now = frames[at];
      if (!now) { setHand(null); setFrame(null); setShown(moves.length); return; }
      const before = frames[at - 1];
      at++;
      setPace(step);
      let pause = step;
      if (now.captured) {
        const taken = before?.pits[now.at] ?? 0;
        setFrame(still || !before ? now : { ...now, stores: before.stores });
        if (!still) {
          setHand({ ...spot(`[data-pit="${now.at}"] svg`), count: taken });
          timer = setTimeout(() => {
            setHand({ ...spot(`[data-store="${moves.length % 2 ? 0 : 1}"]`), count: taken, flying: true });
            timer = setTimeout(() => {
              setHand(null); setFrame(now);
              playGameSound("found", { volume: 0.4, rate: moves.length % 2 ? 1 : 0.7 });
              timer = setTimeout(next, 380);
            }, 460);
          }, 160);
          return;
        }
      } else if (still) setFrame(now);
      else {
        const lifted = now.hand > seeds;
        seeds = now.hand;
        setFrame(now);
        setHand({ ...spot(`[data-pit="${now.at}"] svg`), count: now.hand });
        if (lifted) { pause = step * 1.5; playGameSound("seed", { volume: 0.3, rate: 0.7 }); }
        else playGameSound("seed", { volume: 0.45, rate: 0.92 + (now.pits[now.at]! % 5) * 0.05 });
      }
      timer = setTimeout(next, pause);
    };
    timer = setTimeout(next, still ? 0 : 30);
    return () => clearTimeout(timer);
  }, [settled, level, moves]);

  useEffect(() => {
    if (!computer) return;
    const timer = setTimeout(() => reply.current(ayoReply(state, level.extra?.depth ?? 1, level.extra?.slip ?? 0)), 750);
    return () => clearTimeout(timer);
    // The board only changes when a move is added.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computer, moves.length, level]);

  const legal = settled && !locked && state.turn === 0 ? ayoLegal(state) : [];
  const message = locked && settled ? "" : !settled ? (moves.length % 2 ? "You are sowing" : "The computer is sowing") : computer ? "The computer is choosing" : legal.length < state.pits.slice(0, 6).filter(Boolean).length ? "Pass some seeds over" : "Your turn";
  const pit = (index: number) => {
    const count = view.pits[index]!;
    const own = index < 6;
    const dropped = view.at === index && !frame?.captured && count > 0;
    const content = <><Seeds count={count} turn={index} dropped={dropped} /><b>{count}</b></>;
    const common = { className: "ayo-pit", "data-pit": index, "data-touched": view.at === index || undefined, "data-captured": view.at === index && frame?.captured || undefined };
    return own
      ? <button key={index} type="button" {...common} disabled={!legal.includes(index)} aria-label={`Your hole ${index + 1}, ${count} seeds`} onClick={() => { wakeGameSound(); play(index); }}>{content}</button>
      : <span key={index} {...common} role="img" aria-label={`Computer's hole ${12 - index}, ${count} seeds`}>{content}</span>;
  };
  const turn = settled ? state.turn : resting.turn;
  return <div className="ayo-game" ref={table} style={{ "--pace": `${pace}ms` } as CSSProperties}>
    <div className="ayo-side" data-turn={turn === 1 && !locked || undefined}><span>Computer</span><strong key={view.stores[1]} data-store="1">{view.stores[1]}</strong></div>
    <div className="ayo-board">
      <div className="ayo-row ayo-row-far">{[11, 10, 9, 8, 7, 6].map(pit)}</div>
      <div className="ayo-row">{[0, 1, 2, 3, 4, 5].map(pit)}</div>
    </div>
    <div className="ayo-side ayo-side-you" data-turn={turn === 0 && !locked || undefined}><span>You</span><strong key={view.stores[0]} data-store="0">{view.stores[0]}</strong></div>
    <p className="ayo-turn" aria-live="polite">{message}</p>
    {hand && hand.count > 0 ? <span className="ayo-hand" data-flying={hand.flying || undefined} style={{ transform: `translate(${hand.x}px, ${hand.y}px)` }} aria-hidden><Seeds count={hand.count} turn={2} /></span> : null}
    <EndTimer over={locked && settled} onEnd={onEnd} />
  </div>;
}

/** Seeds keep their places as more arrive, so only the new one moves. */
function Seeds({ count, turn, dropped }: { count: number; turn: number; dropped?: boolean }) {
  const drawn = Math.min(count, 12);
  return <svg viewBox="-24 -24 48 48" aria-hidden>
    {Array.from({ length: drawn }, (_, i) => {
      const reach = 5 * Math.sqrt(i + .25);
      const angle = i * 2.4 + turn * 1.3;
      return <g key={i} transform={`translate(${(Math.cos(angle) * reach).toFixed(2)} ${(Math.sin(angle) * reach).toFixed(2)})`}><ellipse key={i === drawn - 1 && dropped ? `new-${count}` : "still"} className={i === drawn - 1 && dropped ? "ayo-dropped" : undefined} rx="5" ry="4.2" style={{ rotate: `${i * 47 + turn * 20}deg` }} /></g>;
    })}
  </svg>;
}
