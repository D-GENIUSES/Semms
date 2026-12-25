"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isApiError, qk } from "@semms/api";
import { useLeaderboard } from "@semms/api/react";
import { formatDateTime, formatNumber } from "@semms/core";
import { LeaderboardList } from "@/components/leaderboard/leaderboard-list";
import { LeagueJourney } from "@/components/leaderboard/league-journey";
import { Button } from "@/components/ui/button";
import { Group, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

export default function LeaderboardPage() {
  const board = useLeaderboard();
  const qc = useQueryClient();
  const pages = board.data?.pages ?? [];
  const first = pages[0];
  const league = first?.leagues.find(l => l.id === first.league_id);
  const seen = new Set<string>();
  const rows = pages.filter(p => p.league_id === first?.league_id).flatMap(p => p.rows).filter(row => { if (seen.has(row.user_id)) return false; seen.add(row.user_id); return true; });
  useEffect(() => {
    if (board.isFetchNextPageError && isApiError(board.error, "VALIDATION_FAILED")) {
      void qc.resetQueries({ queryKey: qk.leaderboard() });
    }
  }, [board.isFetchNextPageError, board.error, qc]);
  if (board.isPending) return <Screen narrow><LoadingState variant="leaderboard" label="Finding your league…" /></Screen>;
  if (!first) return <Screen narrow><ErrorState error={board.error} onRetry={() => void board.refetch()} /></Screen>;
  return <Screen narrow>
    <LeagueJourney board={first} />
    <Group title={`${league?.name ?? "Your"} league`} action={first.me ? <span className="row-value">You are {ordinal(first.me.rank)}</span> : undefined}>
      {first.me ? null : <p className="group-note">You are hidden from this leaderboard. You can change that in your <Link href="/profile" className="text-action">profile</Link>.</p>}
      {rows.length ? <LeaderboardList rows={rows} label={`${league?.name} league leaderboard`} /> : <EmptyState title="Your league starts here" description="Keep learning and earning XP. Students in this league will show here." />}
    </Group>
    {board.isFetchNextPageError ? <InlineError error={board.error} /> : null}
    {board.hasNextPage ? <Button variant="outline" className="self-center" loading={board.isFetchingNextPage} onClick={() => void board.fetchNextPage()}>Load more</Button> : null}
    <p className="screen-foot">Updated {formatDateTime(first.as_of)}</p>
  </Screen>;
}

function ordinal(value: number) {
  const tail = value % 100;
  const suffix = tail > 10 && tail < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[value % 10] ?? "th";
  return `${formatNumber(value)}${suffix}`;
}
