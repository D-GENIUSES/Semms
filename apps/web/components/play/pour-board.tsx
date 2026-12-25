"use client";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { pourMove, replayPour, tubeDone, TUBE_SIZE, UNDO } from "@semms/core";
import { EndTimer, Moves, type BoardProps } from "./board-parts";
import { loadGameSounds, playGameSound, wakeGameSound } from "./game-sound";

const liquids = ["red", "blue", "yellow", "green", "pink", "teal", "brown", "orange", "stone"];
/** A shape for each colour, so nobody has to tell them apart by colour alone. */
const marks = ["M5 0 10 9H0z", "M0 5a5 5 0 1 0 10 0A5 5 0 1 0 0 5z", "M0 0h10v10H0z", "M5 0l5 5-5 5-5-5z", "M3.5 0h3v3.5H10v3H6.5V10h-3V6.5H0v-3h3.5z", "M0 3.5h10v3H0z", "M3.5 0h3v10h-3z", "M0 1h10L5 10z", "M0 0h10v3H3v7H0z"];

/** A pour on its way. The move is already saved; the drawing catches up. */
interface Pour { id: number; at: number; from: number; to: number; colour: number; count: number; left: number; base: number }

const TRAVEL = 340;
const UNIT = 270;
const RETURN = 330;
const SLOSH = 700;
const smooth = (t: number) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const between = (a: number, b: number, t: number) => a + (b - a) * t;
const degrees = (radians: number) => radians * 180 / Math.PI;

export function PourBoard({ level, moves, play, locked, hint, best, onEnd }: BoardProps & { best?: number; onEnd: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [pours, setPours] = useState<Pour[]>([]);
  const rack = useRef<HTMLDivElement>(null);
  const running = useRef(new Map<number, () => void>());
  const tubes = replayPour(level, moves);
  // Undo wins over a pour that is still being drawn.
  const active = pours.filter(pour => pour.at <= moves.length && !moves.slice(pour.at).includes(UNDO));
  const busy = (index: number) => active.some(pour => pour.from === index || pour.to === index);
  const settled = tubes.map((tube, i) => tubeDone(tube) && !busy(i));
  const done = settled.filter(Boolean).length;

  useEffect(() => { loadGameSounds("pour", "cork", "found"); }, []);
  // Tubes that were already sorted when the game opened do not celebrate again.
  const [before] = useState(() => tubes.map(tubeDone));
  const counted = useRef(done);
  useEffect(() => {
    if (done > counted.current) {
      playGameSound("cork", { volume: 0.45 });
      playGameSound("found", { volume: 0.22, rate: 1.25 });
    }
    counted.current = done;
  }, [done]);

  useLayoutEffect(() => {
    const board = rack.current;
    if (!board) return;
    for (const pour of active) if (!running.current.has(pour.id)) {
      running.current.set(pour.id, animate(board, pour, () => { running.current.delete(pour.id); setPours(list => list.filter(other => other.id !== pour.id)); }));
    }
    for (const [id, cancel] of running.current) if (!active.some(pour => pour.id === id)) { cancel(); running.current.delete(id); }
  });
  useEffect(() => {
    const map = running.current;
    return () => { for (const cancel of map.values()) cancel(); map.clear(); };
  }, []);

  function tap(index: number) {
    wakeGameSound();
    if (picked === index) return setPicked(null);
    const tube = tubes[index]!;
    const canPick = tube.length > 0 && !tubeDone(tube) && !busy(index);
    if (picked === null) { if (canPick) setPicked(index); return; }
    const from = tubes[picked]!;
    const colour = from[from.length - 1]!;
    // A tube that is still pouring has to come back before it can be filled.
    if (active.some(pour => pour.from === index)) return;
    const fits = tube.length < TUBE_SIZE && (!tube.length || tube[tube.length - 1] === colour);
    if (!fits && canPick) return setPicked(index);
    if (!play(pourMove(picked, index))) return setPicked(null);
    let same = 0;
    while (from[from.length - 1 - same] === colour) same++;
    const count = Math.min(same, TUBE_SIZE - tube.length);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const at = moves.length + 1;
      setPours(list => [...list, { id: at, at, from: picked, to: index, colour, count, left: from.length - count, base: tube.length }]);
    }
    setPicked(null);
  }

  return <>
    <div className="pairs-counts"><span>{done} of {level.width - 2} tubes sorted</span><Moves moves={moves} best={best} /></div>
    <div ref={rack} className="pour-rack" role="group" aria-label="Tubes" style={{ "--row": level.width <= 5 ? level.width : Math.ceil(level.width / 2) } as CSSProperties}>
      {tubes.map((tube, i) => {
        const incoming = active.filter(pour => pour.to === i);
        const outgoing = active.find(pour => pour.from === i);
        const still = incoming.length ? tube.slice(0, incoming[0]!.base) : tube;
        return <button key={i} type="button" className="pour-tube" data-tube={i} aria-pressed={picked === i} data-busy={outgoing ? true : undefined} data-done={settled[i] || undefined} data-hint={hint.includes(i) || undefined} disabled={locked} aria-label={`Tube ${i + 1}: ${tube.length ? [...tube].reverse().map(colour => liquids[colour]).join(", ") : "empty"}`} onClick={() => tap(i)}>
          <span className="pour-body" aria-hidden>
            <span className="pour-glass">
              {still.map((colour, at) => <Liquid key={at} colour={colour} count={1} />)}
              {incoming.map(pour => <Liquid key={`in-${pour.id}`} name={`in-${pour.id}`} colour={pour.colour} count={pour.count} empty />)}
              {outgoing ? <Liquid key={`out-${outgoing.id}`} name={`out-${outgoing.id}`} colour={outgoing.colour} count={outgoing.count} /> : null}
            </span>
            <i className="pour-lip" />
            {settled[i] ? <i className="pour-cork" /> : null}
            {settled[i] && !before[i] ? <Confetti colour={tube[0]!} /> : null}
          </span>
        </button>;
      })}
      {active.map(pour => <i key={pour.id} className="pour-stream" data-stream={pour.id} style={{ background: `var(--game-${liquids[pour.colour]})` }} aria-hidden />)}
    </div>
    <EndTimer over={locked && !active.length} onEnd={onEnd} delay={900} />
  </>;
}

function Liquid({ colour, count, name, empty }: { colour: number; count: number; name?: string; empty?: boolean }) {
  return <span className="pour-liquid" data-liquid={name} style={{ height: empty ? 0 : `calc(var(--unit) * ${count})`, background: `var(--game-${liquids[colour]})` }}>
    {Array.from({ length: count }, (_, i) => <svg key={i} viewBox="0 0 10 10"><path d={marks[colour]} /></svg>)}
  </span>;
}

const PIECES = 34;

/** Bursts out of the tube as its cork goes in, then falls and fades. */
function Confetti({ colour }: { colour: number }) {
  const burst = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const box = burst.current;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const flights = Array.from(box.children, (piece, i) => {
      const side = (i / (PIECES - 1) - 0.5) * 2 + (Math.random() - 0.5) * 0.3;
      const across = side * (4 + Math.random() * 3) * rem;
      const up = (20 + Math.random() * 12) * rem * (1 - Math.abs(side) * 0.3);
      const spin = (Math.random() - 0.5) * 1100;
      const steps = 14;
      const frames = Array.from({ length: steps + 1 }, (_, step) => {
        const t = step / steps * 1.5;
        // Fast out of the tube, slowed by the air, then pulled down.
        const x = across * (1 - Math.exp(-2.6 * t));
        const y = -up * t * Math.exp(-0.9 * t) + 7.5 * rem * t * t;
        return { transform: `translate(${x}px, ${y}px) rotate(${spin * t}deg) rotateX(${spin * 1.7 * t}deg)`, opacity: t > 1.05 ? Math.max(0, (1.5 - t) / 0.45) : 1 };
      });
      return piece.animate(frames, { duration: 1300 + Math.random() * 350, delay: 130 + Math.random() * 70, fill: "both" });
    });
    void Promise.all(flights.map(flight => flight.finished)).then(() => setGone(true)).catch(() => {});
    return () => { for (const flight of flights) flight.cancel(); };
  }, []);
  if (gone) return null;
  const colours = [liquids[colour], "yellow", liquids[colour], "pink", "blue", "orange", "green"];
  return <span ref={burst} className="pour-confetti">{Array.from({ length: PIECES }, (_, i) => <i key={i} data-shape={i % 3} style={{ background: `var(--game-${colours[i % colours.length]})` }} />)}</span>;
}

/** Lifts the tube over, tips it round its own lip until the liquid reaches the edge, pours, and brings it back. */
function animate(board: HTMLElement, pour: Pour, finish: () => void): () => void {
  const find = (selector: string) => board.querySelector<HTMLElement>(selector)!;
  const source = find(`[data-tube="${pour.from}"] .pour-body`);
  const target = find(`[data-tube="${pour.to}"] .pour-body`);
  const drain = find(`[data-liquid="out-${pour.id}"]`);
  const rise = find(`[data-liquid="in-${pour.id}"]`);
  const stream = find(`[data-stream="${pour.id}"]`);
  const place = (element: HTMLElement) => {
    let x = 0, y = 0;
    for (let node: HTMLElement | null = element; node && node !== board; node = node.offsetParent as HTMLElement | null) { x += node.offsetLeft; y += node.offsetTop; }
    return { x, y };
  };
  const width = source.offsetWidth;
  const height = source.offsetHeight;
  const unit = parseFloat(getComputedStyle(board).getPropertyValue("--unit")) * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const a = place(source);
  const b = place(target);
  const middle = b.x + width / 2;
  const lift = -unit * 0.4;
  // The tube leans back to the side it came from, unless that would take it off the screen.
  const edge = board.getBoundingClientRect().left;
  const room = { left: edge + middle, right: window.innerWidth - edge - middle };
  let side = a.x <= b.x ? 1 : -1;
  if (side === 1 && room.left < height && room.right > room.left) side = -1;
  else if (side === -1 && room.right < height && room.left > room.right) side = 1;
  const lip = a.x + (side === 1 ? width : 0);
  const moveX = middle - side * width * 0.08 - lip;
  const moveY = b.y - unit * 0.55 - a.y;
  // The angle at which liquid this deep reaches the lip.
  const lean = (units: number) => Math.min(84, degrees(Math.atan((height - units * unit) / (width / 2))));
  const first = lean(pour.left + pour.count);
  const last = lean(pour.left + 0.15);
  const flow = UNIT * pour.count + 60;
  let frame = 0;
  let started = 0;
  let silence: (() => void) | null = null;
  source.style.transformOrigin = side === 1 ? "100% 0" : "0 0";

  const set = (x: number, y: number, angle: number, slosh = 0) => {
    source.style.transform = `translate(${x}px, ${y}px) rotate(${side * angle}deg)`;
    source.style.setProperty("--level", `${-side * angle + slosh}deg`);
  };
  const clear = () => {
    for (const property of ["transform", "transform-origin", "--level"]) source.style.removeProperty(property);
    target.style.removeProperty("--level");
    stream.style.opacity = "0";
  };
  const tick = (now: number) => {
    started ||= now;
    const time = now - started;
    if (time < TRAVEL) {
      const t = time / TRAVEL;
      // Rise first, then across, so it moves in an arc.
      const across = smooth(t);
      set(moveX * across, between(lift, moveY, 1 - (1 - t) ** 2.4), first * smooth(Math.max(0, (t - 0.25) / 0.75)), Math.sin(t * Math.PI) * -side * 5);
    } else if (time < TRAVEL + flow) {
      const t = (time - TRAVEL) / flow;
      silence ??= playGameSound("pour", { volume: 0.6, rate: 0.85 + pour.base * 0.09, endRate: 0.95 + (pour.base + pour.count) * 0.1, seconds: flow / 1000 + 0.12 });
      const poured = Math.min(1, Math.max(0, (t - 0.06) / 0.94));
      set(moveX, moveY, between(first, last, t));
      drain.style.height = `${(1 - t) * pour.count * unit}px`;
      rise.style.height = `${poured * pour.count * unit}px`;
      const top = b.y - unit * 0.55;
      const surface = b.y + target.offsetHeight - (pour.base + poured * pour.count) * unit;
      const fall = Math.min(1, t * flow / 90);
      const tail = Math.max(0, (t * flow - flow + 70) / 70);
      stream.style.opacity = "1";
      stream.style.transform = `translate(${middle + Math.sin(now / 45) * 0.6}px, ${between(top, surface, tail)}px)`;
      stream.style.height = `${Math.max(0, (surface - top) * (fall - tail))}px`;
      target.style.setProperty("--level", `${Math.sin(now / 55) * 2.5 * (1 - t)}deg`);
    } else if (time < TRAVEL + flow + RETURN) {
      const t = (time - TRAVEL - flow) / RETURN;
      const back = smooth(t);
      drain.style.height = "0";
      rise.style.height = `${pour.count * unit}px`;
      stream.style.opacity = "0";
      set(moveX * (1 - back), moveY * (1 - t ** 1.8), last * (1 - smooth(Math.min(1, t * 1.25))), Math.sin(t * Math.PI) * side * 6);
      target.style.setProperty("--level", `${Math.sin(t * 14) * 3 * (1 - t)}deg`);
    } else {
      clear();
      finish();
      settle(source, side);
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); silence?.(); clear(); };
}

/** The liquid rocks a little once the tube is back in its place. */
function settle(tube: HTMLElement, side: number) {
  let started = 0;
  const tick = (now: number) => {
    started ||= now;
    const t = (now - started) / SLOSH;
    // Another pour has taken the tube over.
    if (tube.style.transform || !tube.isConnected) return;
    if (t >= 1) { tube.style.removeProperty("--level"); return; }
    tube.style.setProperty("--level", `${Math.sin(t * 16) * 7 * side * (1 - t) ** 2}deg`);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
