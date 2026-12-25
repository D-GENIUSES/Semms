"use client";

import type { Battle, BattleParticipant } from "@semms/api";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { playerName } from "./outcome";

/** Both players in one line, with the score when the server shows it. */
export function BattleScoreboard({ battle, result, footer, preview = false }: { battle: Pick<Battle, "participants"> & { state?: Battle["state"] }; result?: ReactNode; footer?: ReactNode; preview?: boolean }) {
  const me = battle.participants.find((p) => p.is_me);
  const opponent = battle.participants.find((p) => !p.is_me);
  return (
    <section aria-label="Battle players" className="scoreboard">
      <div className="scoreboard-players">
        <Player participant={me} preview={preview} />
        <span className="versus-mark">vs</span>
        <Player participant={opponent} preview={preview} anchor={opponent?.user_id} />
      </div>
      {result}
      {footer}
    </section>
  );
}

function Player({ participant, anchor, preview }: { participant?: BattleParticipant; anchor?: string; preview: boolean }) {
  const name = participant?.is_me ? "You" : playerName(participant, "Opponent");
  return (
    <div id={anchor ? `battle-player-${anchor}` : undefined} className="scoreboard-player" data-me={participant?.is_me || undefined}>
      <Avatar name={playerName(participant, name)} path={participant?.avatar_path} size={40} />
      <span>
        <span className="scoreboard-name" title={name}>{name}</span>
        {!preview && participant?.correct_count != null ? <strong><span className="sr-only">Score </span>{participant.correct_count}</strong> : null}
      </span>
    </div>
  );
}
