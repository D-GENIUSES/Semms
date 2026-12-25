"use client";

import Link from "next/link";
import type { BattleHistoryItem } from "@semms/api";
import { useBattleHistory } from "@semms/api/react";
import { formatDate, formatXpDelta } from "@semms/core";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Row, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { outcomeLabel, playerName } from "./outcome";

export function BattleHistory() {
  const history = useBattleHistory();
  const items = history.data?.pages.flatMap((p) => p.items) ?? [];

  if (history.isPending) return <Screen narrow><LoadingState label="Loading battle history…" lines={3} /></Screen>;
  if (history.isError && items.length === 0) return <Screen narrow><ErrorState error={history.error} onRetry={() => void history.refetch()} /></Screen>;
  if (items.length === 0) {
    return <Screen narrow><EmptyState title="No battles yet" description="Finished battles show here." action={<Button asChild><Link href="/battles/lobby">Start a battle</Link></Button>} /></Screen>;
  }
  const count = (outcome: BattleHistoryItem["outcome"]) => items.filter(item => item.outcome === outcome).length;

  return (
    <Screen narrow>
      {history.hasNextPage ? null : <section className="group-box"><dl className="stat-strip">
        <div><dt>won</dt><dd>{count("win")}</dd></div>
        <div><dt>lost</dt><dd>{count("loss")}</dd></div>
        <div><dt>{count("draw") === 1 ? "draw" : "draws"}</dt><dd>{count("draw")}</dd></div>
      </dl></section>}
      <section className="group-box" aria-label="Battle history">
        <ul>{items.map((item) => <li key={item.battle_id}><HistoryRow item={item} /></li>)}</ul>
      </section>
      {history.isFetchNextPageError ? <InlineError error={history.error} /> : null}
      {history.hasNextPage ? (
        <Button variant="outline" className="self-center" loading={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>Load more</Button>
      ) : null}
    </Screen>
  );
}

function HistoryRow({ item }: { item: BattleHistoryItem }) {
  const scored = item.my_correct !== null && item.opponent_correct !== null;
  const showXp = item.outcome !== "in_progress" && item.outcome !== "cancelled";
  const label = { win: "Won", loss: "Lost", draw: "Draw" }[item.outcome as "win" | "loss" | "draw"] ?? outcomeLabel(item.outcome);
  return (
    <Row
      href={`/battles/${item.battle_id}`}
      lead={<Avatar name={playerName(item.opponent, "Opponent")} path={item.opponent?.avatar_path} size={40} />}
      title={item.opponent ? playerName(item.opponent, "Opponent") : "No opponent joined"}
      sub={`${item.courses?.map((c) => c.code).join(", ") ?? item.course.code}, ${formatDate(item.created_at)}`}
      trail={<span className="outcome" data-outcome={item.outcome}>
        <strong>{label}{scored ? ` ${item.my_correct} to ${item.opponent_correct}` : ""}</strong>
        {showXp ? <span>{formatXpDelta(item.xp_awarded)}</span> : null}
      </span>}
    />
  );
}
