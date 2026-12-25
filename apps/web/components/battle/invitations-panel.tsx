"use client";

import { useRouter } from "next/navigation";
import { useAcceptBattle, useBattleInvitations, useDeclineBattleInvitation } from "@semms/api/react";
import { pluralize } from "@semms/core";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/ui/list";
import { InlineError } from "@/components/ui/states";
import { playerName } from "./outcome";

/** Challenges waiting for an answer, as rows. Sits inside a group. */
export function InvitationsPanel() {
  const invitations = useBattleInvitations();
  const accept = useAcceptBattle();
  const decline = useDeclineBattleInvitation();
  const router = useRouter();
  const busy = accept.isPending || decline.isPending;
  if (!invitations.data?.invitations.length) return <InlineError error={invitations.error} />;
  return <>
    {invitations.data.invitations.map((invite) => (
      <Row
        key={invite.battle_id}
        className="invite-row"
        lead={<Avatar name={playerName(invite, "A classmate")} size={40} />}
        title={`${playerName(invite, "A classmate")} challenged you`}
        sub={`${invite.courses.join(", ")}, ${pluralize(invite.round_count, "question")}, up to ${Math.ceil(invite.round_count * 27 / 60)} min`}
        trail={<span className="row-buttons">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => decline.mutate(invite.battle_id)}>Decline</Button>
          <Button size="sm" disabled={busy} onClick={() => accept.mutate({ inviteToken: invite.invite_token }, { onSuccess: (battle) => router.push(`/battles/${battle.battle_id}`) })}>Accept</Button>
        </span>}
      />
    ))}
    <InlineError error={accept.error ?? decline.error} />
  </>;
}
