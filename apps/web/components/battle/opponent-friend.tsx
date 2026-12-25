"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import type { BattleParticipant } from "@semms/api";
import { useFriendAction, useFriends } from "@semms/api/react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Row } from "@/components/ui/list";
import { InlineError } from "@/components/ui/states";
import { playerName } from "./outcome";

export function BattleOpponentFriend({ opponent }: { opponent: BattleParticipant }) {
  const friends = useFriends();
  const action = useFriendAction();
  const client = useQueryClient();
  const person = friends.data?.people.find(person => person.user_id === opponent.user_id);
  if (!opponent.user_id || opponent.is_me || person?.state === "blocked") return null;
  const name = playerName(opponent);
  const accepted = person?.state === "accepted";
  const incoming = person?.state === "pending" && person.incoming;
  const sent = person?.state === "pending" && !person.incoming;
  return <section aria-label={`Connect with ${name}`} className="group-box">
    <Row
      lead={<Link href={`/people/${opponent.user_id}`} aria-label={`View ${name}`}><Avatar name={name} path={opponent.avatar_path} size={40} publicProfile /></Link>}
      title={name}
      sub={accepted ? "You are friends" : "Add them to battle again"}
      trail={friends.isError
        ? <Button size="sm" variant="outline" onClick={() => void friends.refetch()}>Try again</Button>
        : <Button size="sm" variant={accepted || sent ? "outline" : "primary"} disabled={friends.isPending || action.isPending || accepted || sent} loading={action.isPending} onClick={() => action.mutate({ userId: opponent.user_id!, action: incoming ? "accept" : "request" }, { onSuccess: state => client.setQueryData(["semms", "social", "friends"], state) })}>
          {friends.isPending ? "Checking…" : accepted ? "Friends" : sent ? "Request sent" : incoming ? "Accept" : "Add friend"}
        </Button>}
    />
    <span role="status" className="sr-only">{accepted ? "You are friends" : sent ? "Friend request sent" : ""}</span>
    <InlineError error={friends.error ?? action.error} />
  </section>;
}
