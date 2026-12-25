"use client";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { newRequestKey, qk, SemmsApiError } from "@semms/api";
import { useSemmsApi, usePuzzleLibrary } from "@semms/api/react";
import { isBoardGame, puzzleReward, replayAyo, replayPuzzle, type PuzzleGame, type PuzzleLevel, type PuzzleLibrary, type PuzzleRun } from "@semms/core";
import { CircleHelp, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DoneTick } from "@/components/ui/done-tick";
import { NativeSelect } from "@/components/ui/input";
import { FooterBar } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import "./play.css";
import { celebrateActivity } from "@/lib/celebrate-activity";
import { ArrowPathBoard } from "./arrow-path-board";
import { ArrowGameChrome, useArrowSound } from "./arrow-game-chrome";
import { BoardGamePlay, boardGameInfo } from "./board-games";
import { loadGameSounds, playGameSound } from "./game-sound";
import { CardFace, cardName } from "./card-face";

const directions = ["↑", "→", "↓", "←"];
const names = ["up", "right", "down", "left"];
const storageKey = (user: string, level: string) => `scholau:puzzle:v1:${user}:${level}`;
type LocalRun = PuzzleRun & { replaces_id?: string; mistakes?: number };
const mazeDirections = [
  { dx: 0, dy: -1, opposite: 2 },
  { dx: 1, dy: 0, opposite: 3 },
  { dx: 0, dy: 1, opposite: 0 },
  { dx: -1, dy: 0, opposite: 1 },
] as const;
type MazeRoute = { index: number; direction: number; path: number[]; exitDirection: number };

function createArrowMaze(level: PuzzleLevel) {
  const columns = level.width;
  const rows = level.cells.length / columns;
  const walls = Array.from({ length: level.cells.length }, () => [true, true, true, true]);
  const neighbor = (index: number, direction: number) => {
    const x = index % columns + mazeDirections[direction]!.dx;
    const y = Math.floor(index / columns) + mazeDirections[direction]!.dy;
    return x < 0 || x >= columns || y < 0 || y >= rows ? -1 : y * columns + x;
  };
  const routes: MazeRoute[] = level.cells.map((direction, index) => {
    const path = [index];
    const visited = new Set(path);
    let current = index;
    let exitDirection = direction;
    while (true) {
      const currentDirection = level.cells[current]!;
      const next = neighbor(current, currentDirection);
      if (next < 0) {
        exitDirection = currentDirection;
        break;
      }
      if (visited.has(next)) throw new Error(`Arrow route loops in ${level.id}.`);
      walls[current]![currentDirection] = false;
      walls[next]![mazeDirections[currentDirection]!.opposite] = false;
      path.push(next);
      visited.add(next);
      current = next;
    }
    return { index, direction, path, exitDirection };
  });

  const exits = new Set(routes.map(route => `${route.path[route.path.length - 1]}:${route.exitDirection}`));
  const wallSegments: string[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const index = y * columns + x;
      if (y === 0 && !exits.has(`${index}:0`)) wallSegments.push(`M${x} ${y}h1`);
      if (x === 0 && !exits.has(`${index}:3`)) wallSegments.push(`M${x} ${y}v1`);
      if (x === columns - 1 && !exits.has(`${index}:1`)) wallSegments.push(`M${x + 1} ${y}v1`);
      if (y === rows - 1 && !exits.has(`${index}:2`)) wallSegments.push(`M${x} ${y + 1}h1`);
      if (x < columns - 1 && walls[index]![1]) wallSegments.push(`M${x + 1} ${y}v1`);
      if (y < rows - 1 && walls[index]![2]) wallSegments.push(`M${x} ${y + 1}h1`);
    }
  }

  const pathData = (route: MazeRoute) => {
    const points = route.path.map(cell => `${cell % columns + 0.5} ${Math.floor(cell / columns) + 0.5}`);
    const last = route.path[route.path.length - 1]!;
    const x = last % columns + 0.5 + mazeDirections[route.exitDirection]!.dx * 0.5;
    const y = Math.floor(last / columns) + 0.5 + mazeDirections[route.exitDirection]!.dy * 0.5;
    points.push(`${x} ${y}`);
    return `M${points.join("L")}`;
  };
  return { columns, rows, routes, walls: wallSegments.join(" "), pathData };
}

export function PuzzlePlayer({ game, userId, initialLevel }: { game: PuzzleGame; userId: string; initialLevel?: string }) {
  const library = usePuzzleLibrary(userId);
  if (library.isPending) return <LoadingState label="Loading puzzles…" />;
  if (library.isError) return <ErrorState error={library.error} title="Games are unavailable right now" onRetry={() => void library.refetch()} />;
  return <Levels key={game} game={game} userId={userId} initialLevel={initialLevel} library={library.data} />;
}

function Levels({ game, userId, initialLevel, library }: { game: PuzzleGame; userId: string; initialLevel?: string; library: PuzzleLibrary }) {
  const levels = library.levels.filter(l => l.game === game);
  const [selected, setSelected] = useState<string | null>(() => initialLevel ?? (isBoardGame(game) ? levels.find(l => !library.progress.some(p => p.level_id === l.id))?.id : null) ?? null);
  useEffect(() => {
    if (game !== "arrows" || initialLevel) return;
    try {
      const saved = localStorage.getItem(`scholau:arrows:level:${userId}`);
      // The saved cursor is browser-only and restored after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setSelected(saved);
    } catch { /* The first level remains available without storage. */ }
  }, [game, initialLevel, userId]);
  function selectLevel(id: string) {
    setSelected(id);
    if (game === "arrows") try { localStorage.setItem(`scholau:arrows:level:${userId}`, id); } catch { /* Optional cursor. */ }
  }
  const level = levels.find(l => l.id === selected) ?? levels[0];
  if (!level) return <EmptyState title="This game is not available yet" />;
  const nextLevel = levels[levels.indexOf(level) + 1];
  const best = library.progress.find(p => p.level_id === level.id)?.best_moves;
  return <div className={game === "arrows" ? "puzzle-shell puzzle-shell--arrows" : "screen pairs-screen"}>
    {game !== "arrows" ? <>
      <ScreenBar title={isBoardGame(game) ? boardGameInfo[game].name : "Pairs"} back="/battles" />
      <ScreenActions><NativeSelect aria-label="Level" className="puzzle-level" value={level.id} onChange={event => setSelected(event.target.value)}>{levels.map(l => <option key={l.id} value={l.id}>Level {l.ordinal}</option>)}</NativeSelect></ScreenActions>
    </> : null}
    <Game key={level.id} level={level} userId={userId} cloud={library.runs.find(r => r.level_id === level.id)} hasNext={Boolean(nextLevel)} next={() => { if (nextLevel) selectLevel(nextLevel.id); }} best={best} />
  </div>;
}

function ArrowMazeBoard({ level, state, move }: { level: PuzzleLevel; state: ReturnType<typeof replayPuzzle>; move: (index: number) => void }) {
  const maze = useMemo(() => createArrowMaze(level), [level]);
  const trailId = `arrow-maze-trail-${level.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const removed = new Set(state.removed);
  return <div className="arrow-maze-board" role="group" aria-label="Arrow maze" style={{ aspectRatio: `${maze.columns} / ${maze.rows}` }}>
    <svg className="arrow-maze-art" viewBox={`0 0 ${maze.columns} ${maze.rows}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={trailId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#35b8ad" />
          <stop offset="100%" stopColor="#f2ae3d" />
        </linearGradient>
      </defs>
      <rect width={maze.columns} height={maze.rows} fill="#f6eddc" />
      {maze.routes.filter(route => removed.has(route.index)).map(route => <path key={`trail-${route.index}`} className="arrow-maze-cleared-route" d={maze.pathData(route)} stroke={`url(#${trailId})`} />)}
      <path className="arrow-maze-walls" d={maze.walls} />
    </svg>
    {maze.routes.map(route => {
      const x = route.index % maze.columns;
      const y = Math.floor(route.index / maze.columns);
      return <button
        key={route.index}
        type="button"
        className="puzzle-cell arrow-maze-cell"
        data-cleared={removed.has(route.index)}
        disabled={removed.has(route.index) || state.complete}
        aria-label={`Row ${Math.floor(route.index / level.width) + 1}, column ${route.index % level.width + 1}, arrow ${names[route.direction]}`}
        style={{ left: `${x / maze.columns * 100}%`, top: `${y / maze.rows * 100}%`, width: `${100 / maze.columns}%`, height: `${100 / maze.rows}%` }}
        onClick={() => move(route.index)}
      >{directions[route.direction]}</button>;
    })}
  </div>;
}

function Game({ level, userId, cloud, hasNext, next, best }: { level: PuzzleLevel; userId: string; cloud?: PuzzleRun; hasNext: boolean; next: () => void; best?: number }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const [run, setRun] = useState<LocalRun | null>(null);
  const [status, setStatus] = useState("Loading saved game…");
  const [notice, setNotice] = useState("");
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [hint, setHint] = useState<number>();
  const sound = useArrowSound();
  useEffect(() => { if (level.game === "pairs") loadGameSounds("card", "found"); }, [level.game]);
  const latest = useRef<LocalRun | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const stopped = useRef(false);
  const alive = useRef(true);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const acknowledged = useRef("");
  const [resultShown] = useState(() => { let resolve = () => {}; const promise = new Promise<void>(done => { resolve = done; }); return { promise, resolve }; });

  const sync = useCallback(() => {
    const current = latest.current;
    queue.current = queue.current.then(async () => {
      if (!current || stopped.current) return;
      const signature = `${current.id}:${JSON.stringify(current.moves)}`;
      if (signature === acknowledged.current) return;
      try {
        const saved = await api.savePuzzleRun({ id: current.id, levelId: level.id, moves: current.moves });
        acknowledged.current = signature;
        if (alive.current && latest.current?.id === saved.id && latest.current.moves.length === saved.moves.length) setStatus(saved.completed ? "Result verified and saved" : "Saved");
        void qc.invalidateQueries({ queryKey: qk.puzzles(userId) });
        if (saved.completed) {
          void qc.invalidateQueries({ queryKey: ["semms"] });
          // Let the last move finish and the result appear before anything opens over it.
          if (isBoardGame(level.game)) await Promise.race([resultShown.promise, new Promise(resolve => setTimeout(resolve, 9000))]);
          void celebrateActivity(api, qc, `puzzle:${saved.id}`, userId).catch(() => {});
        }
      } catch (error) {
        if (error instanceof SemmsApiError && ["STALE_REVISION", "FORBIDDEN", "VALIDATION_FAILED", "UNAUTHENTICATED"].includes(error.code)) {
          stopped.current = true;
          if (alive.current) setStatus("Save conflict. Reload before continuing.");
        } else if (alive.current) setStatus("Saved on this device · Cloud sync pending");
      }
    });
    return queue.current;
  }, [api, level.game, level.id, qc, resultShown, userId]);

  useEffect(() => {
    alive.current = true;
    let initial: LocalRun = cloud ?? { id: newRequestKey(), level_id: level.id, moves: [], completed: false };
    try {
      const raw = localStorage.getItem(storageKey(userId, level.id));
      if (raw) {
        const local = JSON.parse(raw) as LocalRun;
        if (typeof local.id === "string" && /^[0-9a-f-]{36}$/i.test(local.id) && local.level_id === level.id && Array.isArray(local.moves)) {
          const checked = replayPuzzle(level, local.moves);
          // Same-run local writes can only extend the cloud prefix. Never overwrite another run silently.
          if (!cloud || (cloud.id === local.id && cloud.moves.every((m, i) => local.moves[i] === m) && local.moves.length >= cloud.moves.length) || (local.id !== cloud.id && (local.replaces_id === cloud.id || Date.parse(local.updated_at ?? "") > Date.parse(cloud.updated_at ?? "")))) initial = { ...local, completed: checked.complete };
        }
      }
    } catch { /* Storage may be blocked or contain obsolete data. */ }
    latest.current = initial;
    acknowledged.current = cloud && cloud.id === initial.id && JSON.stringify(cloud.moves) === JSON.stringify(initial.moves) ? `${cloud.id}:${JSON.stringify(cloud.moves)}` : "";
    // Restore only after hydration; browser storage is never read during SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRun(initial);
    setStatus("Ready");
    const interval = setInterval(() => void sync(), 5000);
    const onHide = () => { if (document.visibilityState === "hidden") void sync(); };
    const onOnline = () => void sync();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onOnline);
    return () => {
      alive.current = false;
      clearInterval(interval);
      if (revealTimer.current) clearTimeout(revealTimer.current);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", onOnline);
      void sync();
    };
    // A cloud refetch must not replace the player's live board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id, userId, sync]);

  function persist(value: LocalRun) {
    value.updated_at = new Date().toISOString();
    latest.current = value;
    setRun(value);
    try { localStorage.setItem(storageKey(userId, level.id), JSON.stringify(value)); setStatus("Saved on this device"); }
    catch { setStatus("Device storage unavailable · Keep this page open until synced"); }
    if (value.completed) void sync();
  }
  // An Ayo game the computer has won is over, so there is nothing to warn about.
  const lost = level.game === "ayo" && Boolean(run) && replayAyo(level, run!.moves).over;
  function restart() {
    if (level.game !== "arrows" && run && !run.completed && !lost && run.moves.length && !window.confirm("Restart this level? Your current board will be replaced.")) return;
    void sync();
    stopped.current = false;
    setPaused(false); setNotice(""); setRevealed([]); setHint(undefined);
    if (revealTimer.current) clearTimeout(revealTimer.current);
    persist({ id: newRequestKey(), level_id: level.id, moves: [], completed: false, replaces_id: run?.id });
  }
  if (!run) return <p className="puzzle-status">{status}</p>;
  const state = replayPuzzle(level, run.moves);
  function move(index: number) {
    if (!run || paused || stopped.current || revealed.length || state.complete || (level.game === "arrows" && (run.mistakes ?? 0) >= 3)) return false;
    try {
      const moves = [...run.moves, index];
      const result = replayPuzzle(level, moves);
      if (level.game === "pairs" && state.open !== null) {
        setRevealed([state.open, index]);
        if (level.cells[state.open] === level.cells[index]) playGameSound("found", { volume: 0.4 });
        revealTimer.current = setTimeout(() => setRevealed([]), 950);
      }
      setNotice(""); setHint(undefined);
      if (level.game === "pairs") playGameSound("card", { volume: 0.5 });
      if (level.game === "arrows") sound.play(result.complete ? "clear" : "tap");
      persist({ ...run, moves, completed: result.complete });
      return true;
    } catch (error) {
      if (level.game === "arrows") {
        persist({ ...run, mistakes: Math.min(3, (run.mistakes ?? 0) + 1) });
        setNotice("That path is blocked. Try an outward-facing arrow.");
      } else setNotice(error instanceof Error ? error.message : "Try another cell.");
      return false;
    }
  }
  if (isBoardGame(level.game)) return <>
    <BoardGameTools game={level.game} sound={sound} />
    <BoardGamePlay key={run.id} level={level} moves={run.moves} complete={state.complete} play={move} restart={restart} next={next} hasNext={hasNext} best={best} saved={status.includes("verified")} problem={notice || (/pending|unavailable|conflict/i.test(status) ? status : "")} sync={/pending|conflict/i.test(status) ? () => void sync() : undefined} onResult={() => { if (state.complete) sound.play("clear"); setTimeout(() => resultShown.resolve(), 1400); }} />
  </>;
  if (level.game === "arrows") return <ArrowGameChrome level={level} remaining={level.cells.length - state.removed.length} lives={Math.max(0, 3 - (run.mistakes ?? 0))} complete={state.complete} paused={paused} status={notice || (/pending|unavailable|conflict/i.test(status) ? status : "")} hasNext={hasNext} next={next} restart={restart} pause={() => { setPaused(!paused); void sync(); }} muted={sound.muted} toggleSound={sound.toggle} hint={() => {
    for (let index = 0; index < level.cells.length; index++) {
      if (state.removed.includes(index)) continue;
      try { replayPuzzle(level, [...run.moves, index]); setHint(index); setNotice("Try the highlighted arrow."); break; } catch { /* Keep looking for a clear exit. */ }
    }
  }}>
    {level.version >= 3 ? <ArrowPathBoard level={level} state={state} move={move} hint={hint} disabled={paused || /conflict/i.test(status) || state.complete || (run.mistakes ?? 0) >= 3} /> : <ArrowMazeBoard level={level} state={state} move={move} />}
  </ArrowGameChrome>;
  const found = state.matched.length / 2;
  return <>
    <BoardGameTools sound={sound} />
    <section className="stage pairs-stage">
      <div className="pairs-counts"><span>{found} of {level.cells.length / 2} pairs</span><span>{Math.floor(run.moves.length / 2)} moves{best ? `, best ${best / 2}` : ""}</span></div>
      {state.complete ? <div className="pairs-message">
        <DoneTick />
        <h2>All pairs found</h2>
        <p>{puzzleReward(level)} XP the first time you clear this level. {status.includes("verified") ? "Your result is saved." : "Your result saves when you are online."}</p>
      </div> : paused ? <div className="pairs-message"><h2>Paused</h2><p>Take your time. Your game is saved.</p></div> : <div className="puzzle-board" style={{ gridTemplateColumns: `repeat(${level.width}, minmax(0, 1fr))` }} aria-label="Pairs board">
        {level.cells.map((cell, i) => {
          const matched = state.matched.includes(i);
          const faceUp = matched || state.open === i || revealed.includes(i);
          return <button key={i} type="button" className="puzzle-cell" style={{ "--wait": `${(i % level.width + Math.floor(i / level.width)) * 28}ms` } as CSSProperties} data-up={faceUp || undefined} data-matched={matched} disabled={matched || state.open === i || state.complete || revealed.length > 0} aria-label={`Card ${i + 1}${faceUp ? `, ${cardName(cell)}${matched ? ", matched" : ""}` : ", face down"}`} onClick={() => move(i)}><span className="card-turn" aria-hidden><i /><CardFace value={cell} /></span></button>;
        })}
      </div>}
      <p className="pairs-status" role="status">{notice || status}{/pending|conflict/i.test(status) ? <button type="button" className="text-action ml-3" onClick={() => void sync()}>Save now</button> : null}</p>
    </section>
    <FooterBar>
      <Button variant="outline" onClick={restart}>{state.complete ? "Play again" : "Restart"}</Button>
      {state.complete ? <Button onClick={next} disabled={!hasNext}>{hasNext ? "Next level" : "All levels complete"}</Button> : <Button onClick={() => { setPaused(!paused); void sync(); }}>{paused ? "Continue" : "Pause"}</Button>}
    </FooterBar>
  </>;
}

function BoardGameTools({ game, sound }: { game?: keyof typeof boardGameInfo; sound: ReturnType<typeof useArrowSound> }) {
  const [open, setOpen] = useState(false);
  return <>
    <ScreenActions>
      <span className="game-tools">
        {game ? <button type="button" aria-label="How to play" onClick={() => setOpen(true)}><CircleHelp size={21} aria-hidden /></button> : null}
        <button type="button" aria-label="Sound" aria-pressed={!sound.muted} onClick={sound.toggle}>{sound.muted ? <VolumeX size={21} aria-hidden /> : <Volume2 size={21} aria-hidden />}</button>
      </span>
    </ScreenActions>
    {game ? <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogTitle>How to play {boardGameInfo[game].name}</DialogTitle>
        <DialogDescription asChild><ul className="game-how">{boardGameInfo[game].how.map(line => <li key={line}>{line}</li>)}</ul></DialogDescription>
      </DialogContent>
    </Dialog> : null}
  </>;
}
