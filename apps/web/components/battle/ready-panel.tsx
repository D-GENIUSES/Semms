"use client";

import { Check } from "lucide-react";
import type { Battle } from "@semms/api";
import { useReadyBattle } from "@semms/api/react";
import { formatCountdown } from "@semms/core";

import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar } from "@/components/ui/list";
import { LiveRegion } from "@/components/ui/misc";
import { InlineError } from "@/components/ui/states";
import { Versus } from "./versus";
import { useRefetchWhenDue } from "./hooks";
import { playerName } from "./outcome";
import { BattleRulesList } from "./rules-card";
export function ReadyPanel({ battle, refetch }: { battle: Battle; refetch: () => unknown }) {
  const ready = useReadyBattle();
  const remaining = useRefetchWhenDue(battle.ready_deadline, refetch);
  const opponent = battle.participants.find((p) => !p.is_me);
  const iAmReady = Boolean(battle.me?.ready);
  const opponentReady = Boolean(opponent?.ready);
  const me = battle.participants.find((p) => p.is_me);
  return <>
    <CenterStage>
      <Versus
        left={{ name: "You", path: me?.avatar_path, sub: iAmReady ? "Ready" : "Not ready" }}
        right={opponent ? { name: playerName(opponent), path: opponent.avatar_path, userId: opponent.user_id, sub: opponentReady ? "Ready" : "Not ready" } : null}
      />
      <h2>{opponent ? "Ready to play?" : "Opponent found"}</h2>
      <p>You both need to be ready before the time runs out.</p>
      <dl className="stat-strip stat-box">
        <div><dt>course</dt><dd>{battle.courses?.map((c) => c.code).join(", ") ?? battle.course?.code}</dd></div>
        <div><dt>questions</dt><dd>{battle.round_count}</dd></div>
        <div><dt>time left</dt><dd className={remaining < 5000 ? "text-danger" : undefined}>{formatCountdown(remaining)}</dd></div>
      </dl>
      <InlineError error={ready.error} />
      <LiveRegion>
        {iAmReady ? (opponentReady ? "Both players are ready." : "You're ready. Waiting for your opponent.") : ""}
      </LiveRegion>
      <details className="why-box stage-form text-left">
        <summary>Battle rules</summary>
        <BattleRulesList />
      </details>
    </CenterStage>
    <FooterBar>
      <Button onClick={() => ready.mutate({ battleId: battle.battle_id })} loading={ready.isPending} disabled={iAmReady}>
        {iAmReady ? <><Check aria-hidden /> You&apos;re ready</> : "I'm ready"}
      </Button>
    </FooterBar>
  </>;
}
