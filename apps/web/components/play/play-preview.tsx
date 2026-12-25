"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SemmsApiProvider } from "@semms/api/react";
import type { SemmsApi } from "@semms/api";
import type { PuzzleGame } from "@semms/core";
import { PuzzlePlayer } from "./puzzle-player";
import { PlayCatalog } from "./play-catalog";
import { ShellFrame } from "@/components/shell/shell-frame";

/** Development-only fixture: the browser test intercepts every request. */
export function PlayPreview({ game, initialLevel }: { game?: PuzzleGame; initialLevel?: string }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  const [api] = useState(() => {
    async function request(action: string, args?: unknown) {
      const response = await fetch(`/__play-fixture/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args ?? {}) });
      if (!response.ok) throw new Error("Run through the Play browser test.");
      return response.json();
    }
    return { getHomeSummary: () => request("home"), getPuzzleLibrary: () => request("library"), savePuzzleRun: (args: unknown) => request("save", args), getMyProfile: async () => ({ id: "play-preview", display_name: "Learner" }), getLeaderboard: () => request("leaderboard"), getBattleInvitations: () => request("invitations"), getMyLiveBattle: async () => null } as unknown as SemmsApi;
  });
  return <QueryClientProvider client={client}><SemmsApiProvider api={api}><ShellFrame pathname={game ? `/play/${game}` : "/battles"} displayName="Learner">{game ? <PuzzlePlayer game={game} userId="play-preview" initialLevel={initialLevel} /> : <PlayCatalog />}</ShellFrame></SemmsApiProvider></QueryClientProvider>;
}
