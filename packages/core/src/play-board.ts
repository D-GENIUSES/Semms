import type { PuzzleGame, PuzzleLevel } from "./play";

/**
 * Rules for the five board games. The database replays the same rules in private.replay_board_game,
 * so a change here needs a matching migration. scripts/test-play-games.mjs checks that they agree.
 */
export type BoardGame = "ayo" | "pour" | "lights" | "words" | "target";
export const BOARD_GAMES: readonly BoardGame[] = ["ayo", "pour", "lights", "words", "target"];
export const isBoardGame = (game: string): game is BoardGame => (BOARD_GAMES as readonly string[]).includes(game);

/** A take-back is stored as a move, so a saved game only ever grows. */
export const UNDO = 999;
export const canUndo = (game: PuzzleGame) => game === "pour" || game === "lights" || game === "target";

export function effectiveMoves(level: PuzzleLevel, moves: number[]): number[] {
  const kept: number[] = [];
  for (const move of moves) {
    if (!Number.isInteger(move) || move < 0) throw new Error("Invalid move");
    if (move !== UNDO) kept.push(move);
    else if (!canUndo(level.game) || kept.pop() === undefined) throw new Error("Nothing to undo");
  }
  return kept;
}

/* Lights on: a tap switches a window and the ones above, below and beside it. */

export function lightNeighbours(level: PuzzleLevel, index: number): number[] {
  const { width, cells } = level;
  const column = index % width;
  return [
    index,
    ...(index >= width ? [index - width] : []),
    ...(index + width < cells.length ? [index + width] : []),
    ...(column > 0 ? [index - 1] : []),
    ...(column < width - 1 ? [index + 1] : []),
  ];
}

export function replayLights(level: PuzzleLevel, moves: number[]): number[] {
  const lit = [...level.cells];
  for (const index of effectiveMoves(level, moves)) {
    if (index >= lit.length) throw new Error("Invalid move");
    for (const cell of lightNeighbours(level, index)) lit[cell] = lit[cell] ? 0 : 1;
  }
  return lit;
}

/** Windows to press from this board, or null when it cannot be solved. */
export function solveLights(level: PuzzleLevel, lit: number[]): number[] | null {
  const size = lit.length;
  const rows = lit.map((on, cell) => {
    const row = new Array<number>(size + 1).fill(0);
    for (const press of lightNeighbours(level, cell)) row[press] = 1;
    row[size] = on ? 0 : 1;
    return row;
  });
  const pivots: number[] = [];
  let rank = 0;
  for (let column = 0; column < size; column++) {
    const found = rows.findIndex((row, i) => i >= rank && row[column]);
    if (found < 0) continue;
    [rows[rank], rows[found]] = [rows[found]!, rows[rank]!];
    for (let i = 0; i < size; i++) if (i !== rank && rows[i]![column]) rows[i] = rows[i]!.map((value, at) => value ^ rows[rank]![at]!);
    pivots.push(column);
    rank++;
  }
  if (rows.slice(rank).some(row => row[size])) return null;
  return pivots.filter((_, i) => rows[i]![size]);
}

/* Pour: move the top colour on to the same colour or into an empty tube. */

export const TUBE_SIZE = 4;
export const pourMove = (from: number, to: number) => from * 16 + to;

export function pourTubes(tubes: number[][], from: number, to: number): number[][] {
  const source = tubes[from];
  const target = tubes[to];
  if (!source || !target || from === to) throw new Error("Invalid move");
  const colour = source[source.length - 1];
  if (colour === undefined) throw new Error("That tube is empty.");
  if (target.length >= TUBE_SIZE) throw new Error("That tube is full.");
  if (target.length && target[target.length - 1] !== colour) throw new Error("The top colours have to match.");
  const a = [...source];
  const b = [...target];
  while (a.length && a[a.length - 1] === colour && b.length < TUBE_SIZE) b.push(a.pop()!);
  return tubes.map((tube, i) => i === from ? a : i === to ? b : tube);
}

export function replayPour(level: PuzzleLevel, moves: number[]): number[][] {
  let tubes = Array.from({ length: level.width }, (_, i) => level.cells.slice(i * TUBE_SIZE, (i + 1) * TUBE_SIZE).filter(colour => colour >= 0));
  for (const move of effectiveMoves(level, moves)) tubes = pourTubes(tubes, Math.floor(move / 16), move % 16);
  return tubes;
}

export const tubeDone = (tube: number[]) => tube.length === TUBE_SIZE && tube.every(colour => colour === tube[0]);
export const pourComplete = (tubes: number[][]) => tubes.every(tube => !tube.length || tubeDone(tube));

/** Depth-first search. Gives a way to finish, not always the shortest one. */
export function solvePour(tubes: number[][], limit = 60_000): number[] | null {
  const seen = new Set<string>();
  const path: number[] = [];
  let visits = 0;
  function search(state: number[][]): boolean {
    if (pourComplete(state)) return true;
    const key = state.map(tube => tube.join(",")).sort().join("|");
    if (seen.has(key) || ++visits > limit) return false;
    seen.add(key);
    const options: { move: number; next: number[][]; score: number }[] = [];
    for (let from = 0; from < state.length; from++) {
      const source = state[from]!;
      if (!source.length || tubeDone(source)) continue;
      const single = source.every(colour => colour === source[0]);
      let triedEmpty = false;
      for (let to = 0; to < state.length; to++) {
        const target = state[to]!;
        if (from === to || target.length >= TUBE_SIZE) continue;
        if (!target.length) {
          if (single || triedEmpty) continue;
          triedEmpty = true;
        } else if (target[target.length - 1] !== source[source.length - 1]) continue;
        const next = pourTubes(state, from, to);
        options.push({ move: pourMove(from, to), next, score: (next[from]!.length ? 0 : 4) + (tubeDone(next[to]!) ? 5 : 0) + (target.length ? 2 : 0) });
      }
    }
    options.sort((a, b) => b.score - a.score);
    for (const option of options) {
      path.push(option.move);
      if (search(option.next)) return true;
      path.pop();
    }
    return false;
  }
  return search(tubes) ? path : null;
}

/* Target: join all the numbers, two at a time, to make the target. */

export const OPERATIONS = ["+", "−", "×", "÷"] as const;
export const targetMove = (first: number, operation: number, second: number) => (first * 8 + second) * 4 + operation;

export function calculate(a: number, operation: number, b: number): number | null {
  const value = operation === 0 ? a + b : operation === 1 ? a - b : operation === 2 ? a * b : a % b ? 0 : a / b;
  return Number.isInteger(value) && value > 0 && value <= 9999 ? value : null;
}

export interface TargetStep { a: number; operation: number; b: number; value: number }
export function replayTarget(level: PuzzleLevel, moves: number[]): { numbers: (number | null)[]; steps: TargetStep[] } {
  const numbers: (number | null)[] = [...level.cells];
  const steps: TargetStep[] = [];
  for (const move of effectiveMoves(level, moves)) {
    const operation = move % 4;
    const second = Math.floor(move / 4) % 8;
    const first = Math.floor(move / 32);
    const a = numbers[first];
    const b = numbers[second];
    if (first === second || a == null || b == null) throw new Error("Invalid move");
    const value = calculate(a, operation, b);
    if (value === null) throw new Error(operation === 3 ? `${a} does not divide evenly by ${b}.` : operation === 1 ? "The answer has to be more than zero." : "That number is too big.");
    numbers[first] = null;
    numbers[second] = value;
    steps.push({ a, operation, b, value });
  }
  return { numbers, steps };
}

export function solveTarget(numbers: (number | null)[], target: number): number[] | null {
  const live = numbers.flatMap((value, i) => value === null ? [] : [i]);
  if (live.length === 1) return numbers[live[0]!] === target ? [] : null;
  for (const first of live) for (const second of live) {
    if (first === second) continue;
    for (let operation = 0; operation < 4; operation++) {
      if (operation % 2 === 0 && first > second) continue;
      const value = calculate(numbers[first]!, operation, numbers[second]!);
      if (value === null) continue;
      const rest = solveTarget(numbers.map((n, i) => i === first ? null : i === second ? value : n), target);
      if (rest) return [targetMove(first, operation, second), ...rest];
    }
  }
  return null;
}

/* Word hunt: each move is the number of a clue whose word has been found. */

export function replayWords(level: PuzzleLevel, moves: number[]): number[] {
  const found = effectiveMoves(level, moves);
  if (new Set(found).size !== found.length || found.some(word => word >= (level.paths?.length ?? 0))) throw new Error("Invalid move");
  return found;
}

/* Ayo: the Yoruba game with relay sowing. Pits 0 to 5 are the player's, 6 to 11 the computer's. */

const SEEDS = 48;
const MAX_LAPS = 64;
const MAX_TURNS = 300;
export interface AyoState { pits: number[]; stores: [number, number]; turn: 0 | 1; over: boolean; turns: number }
/** One moment of a move, for drawing it: seeds in the hand and the pit just touched. */
export interface AyoFrame { pits: number[]; stores: [number, number]; at: number; hand: number; captured?: boolean }

const sideOf = (pit: number) => pit < 6 ? 0 : 1;
const seedsOn = (pits: number[], side: number) => pits.slice(side * 6, side * 6 + 6).reduce((sum, n) => sum + n, 0);

function sow(state: AyoState, pit: number, frames?: AyoFrame[]): { pits: number[]; stores: [number, number] } {
  const pits = [...state.pits];
  const stores: [number, number] = [...state.stores];
  let start = pit;
  for (let lap = 0; lap < MAX_LAPS; lap++) {
    let hand = pits[start]!;
    pits[start] = 0;
    frames?.push({ pits: [...pits], stores: [...stores], at: start, hand });
    let at = start;
    while (hand > 0) {
      at = (at + 1) % 12;
      if (at === start) continue;
      pits[at]!++;
      hand--;
      frames?.push({ pits: [...pits], stores: [...stores], at, hand });
    }
    if (pits[at]! > 1) { start = at; continue; }
    const across = 11 - at;
    if (sideOf(at) === state.turn && pits[across]) {
      stores[state.turn] += pits[across]!;
      pits[across] = 0;
      frames?.push({ pits: [...pits], stores: [...stores], at: across, hand: 0, captured: true });
    }
    break;
  }
  return { pits, stores };
}

/** A player whose opponent has run out of seeds must pass some over when they can. */
export function ayoLegal(state: AyoState): number[] {
  if (state.over) return [];
  const own = Array.from({ length: 6 }, (_, i) => state.turn * 6 + i).filter(pit => state.pits[pit]);
  if (seedsOn(state.pits, 1 - state.turn)) return own;
  return own.filter(pit => seedsOn(sow(state, pit).pits, 1 - state.turn));
}

export const ayoStart = (level: PuzzleLevel): AyoState => ({ pits: [...level.cells], stores: [0, 0], turn: 0, over: false, turns: 0 });

export function ayoPlay(state: AyoState, pit: number, frames?: AyoFrame[]): AyoState {
  if (!ayoLegal(state).includes(pit)) throw new Error(state.pits[pit] && sideOf(pit) === state.turn ? "Pass some seeds to the other side." : "Choose one of your own holes with seeds in it.");
  const { pits, stores } = sow(state, pit, frames);
  const next: AyoState = { pits, stores, turn: state.turn ? 0 : 1, over: false, turns: state.turns + 1 };
  if (Math.max(...stores) * 2 > SEEDS || next.turns >= MAX_TURNS) next.over = true;
  else if (!ayoLegal(next).length) {
    // Nobody can go on: each side keeps the seeds still in its own holes.
    next.stores = [stores[0] + seedsOn(pits, 0), stores[1] + seedsOn(pits, 1)];
    next.pits = pits.map(() => 0);
    next.over = true;
  }
  return next;
}

export function replayAyo(level: PuzzleLevel, moves: number[]): AyoState {
  let state = ayoStart(level);
  for (const pit of effectiveMoves(level, moves)) state = ayoPlay(state, pit);
  return state;
}

export const ayoWon = (state: AyoState) => state.over && state.stores[0] > state.stores[1];

/** The computer looks `depth` turns ahead. `slip` is how often, out of 10, it plays a careless move. */
export function ayoReply(state: AyoState, depth: number, slip: number): number {
  const options = ayoLegal(state);
  const roll = (state.turns * 7 + state.stores[0] * 3 + state.stores[1] * 5 + state.pits[8]! * 11) % 10;
  if (roll < slip) return options[(state.turns * 5 + state.stores[0]) % options.length]!;
  const value = (s: AyoState) => s.stores[1] - s.stores[0] + (s.over ? Math.sign(s.stores[1] - s.stores[0]) * 100 : 0);
  function look(s: AyoState, left: number, low: number, high: number): number {
    if (s.over || !left) return value(s);
    for (const pit of ayoLegal(s)) {
      const score = look(ayoPlay(s, pit), left - 1, low, high);
      if (s.turn) low = Math.max(low, score); else high = Math.min(high, score);
      if (low >= high) break;
    }
    return s.turn ? low : high;
  }
  let best = options[0]!;
  let bestScore = -Infinity;
  for (const pit of options) {
    const score = look(ayoPlay(state, pit), depth - 1, bestScore, Infinity);
    if (score > bestScore) { bestScore = score; best = pit; }
  }
  return best;
}

export function boardComplete(level: PuzzleLevel, moves: number[]): boolean {
  switch (level.game) {
    case "lights": return replayLights(level, moves).every(Boolean);
    case "pour": return pourComplete(replayPour(level, moves));
    case "words": return replayWords(level, moves).length === level.paths?.length;
    case "ayo": return ayoWon(replayAyo(level, moves));
    case "target": {
      const left = replayTarget(level, moves).numbers.filter(n => n !== null);
      return left.length === 1 && left[0] === level.extra?.target;
    }
    default: throw new Error("Unknown game");
  }
}
