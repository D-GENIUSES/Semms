"use client";
import { useEffect, useRef } from "react";
import type { PuzzleLevel } from "@semms/core";

export interface BoardProps { level: PuzzleLevel; moves: number[]; play: (move: number) => boolean; locked: boolean; hint: number[] }

/** A finished board stays on screen for a moment before the result replaces it. */
export function EndTimer({ over, onEnd, delay = 1100 }: { over: boolean; onEnd: () => void; delay?: number }) {
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    if (!over) return;
    const timer = setTimeout(() => end.current(), delay);
    return () => clearTimeout(timer);
  }, [over, delay]);
  return null;
}

export const Moves = ({ moves, best }: { moves: number[]; best?: number }) => <span>{moves.length} {moves.length === 1 ? "move" : "moves"}{best ? `, best ${best}` : ""}</span>;
