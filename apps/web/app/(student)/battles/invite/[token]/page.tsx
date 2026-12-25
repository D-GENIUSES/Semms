"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { isApiError } from "@semms/api";
import { useAcceptBattle, useBattleInvitePreview, useProfile } from "@semms/api/react";
import { slotBusyHref } from "@/components/battle/action-error";
import { BattleRulesList } from "@/components/battle/rules-card";
import { Versus } from "@/components/battle/versus";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CenterStage, FooterBar, Screen } from "@/components/ui/list";
import { InlineError } from "@/components/ui/states";

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const accept = useAcceptBattle();
  const profile = useProfile();
  const preview = useBattleInvitePreview(token);

  const onAccept = () => {
    accept.mutate({ inviteToken: token }, { onSuccess: (battle) => router.push(`/battles/${battle.battle_id}`) });
  };

  return (
    <Screen narrow>
      <CenterStage>
        <Versus left={{ name: "Classmate" }} right={{ name: "You", path: profile.data?.avatar_path }} />
        <h2>You are invited to a battle</h2>
        <p>{preview.data ? preview.data.courses.join(", ") : "Loading the details…"}</p>
        <dl className="stat-strip stat-box">
          <div><dt>questions</dt><dd>{preview.data?.round_count ?? "…"}</dd></div>
          <div><dt>to answer</dt><dd>5 to 15 s</dd></div>
          <div><dt>invite lasts</dt><dd>5 min</dd></div>
        </dl>
        <InlineError error={preview.error} />
        <InviteError error={accept.error} onRetry={accept.retryLast} />
        <details className="why-box stage-form text-left"><summary>Battle rules</summary><BattleRulesList /></details>
      </CenterStage>
      <FooterBar>
        <Button asChild variant="outline"><Link href="/battles">Not now</Link></Button>
        <Button onClick={onAccept} loading={accept.isPending} disabled={accept.isSuccess || !preview.data}>Accept</Button>
      </FooterBar>
    </Screen>
  );
}

function InviteError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (!error) return null;
  if (isApiError(error, "QUEUE_EXPIRED")) {
    return (
      <Alert tone="warning" role="alert" title="Invitation expired">
        This invitation has expired. Invitations last 5 minutes. Ask your classmate to send a new link.
      </Alert>
    );
  }
  if (isApiError(error, "BATTLE_FULL")) {
    return (
      <Alert tone="warning" role="alert" title="This battle can no longer be joined">
        Someone else already joined, or the battle has moved on. You can start your own battle instead.
      </Alert>
    );
  }
  if (isApiError(error, "NOT_ENROLLED")) {
    return (
      <Alert
        tone="warning"
        role="alert"
        title="Enroll in this course first"
        action={
          <Button asChild size="sm" variant="secondary">
            <Link href="/home">Go to Home</Link>
          </Button>
        }
      >
        You need to be enrolled in all the selected courses to accept.
      </Alert>
    );
  }
  if (isApiError(error, "FORBIDDEN")) {
    return (
      <Alert
        tone="info"
        role="alert"
        title="Invitation unavailable"
        action={
          <Button asChild size="sm" variant="secondary">
            <Link href="/battles">Go to battles</Link>
          </Button>
        }
      >
        This invitation may be reserved for someone else. You also cannot accept your own challenge.
      </Alert>
    );
  }
  if (isApiError(error, "SLOT_BUSY")) {
    return (
      <Alert
        tone="warning"
        role="alert"
        title="You already have a live battle or queue entry"
        action={
          <Button asChild size="sm">
            <Link href={slotBusyHref(error) ?? "/battles"}>Resume</Link>
          </Button>
        }
      >
        Finish or leave it before accepting this challenge.
      </Alert>
    );
  }
  if (isApiError(error, "NETWORK")) {
    return (
      <Alert
        tone="error"
        role="alert"
        title="We couldn't reach Senns"
        action={
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        }
      >
        Check your connection and try again.
      </Alert>
    );
  }
  return <InlineError error={error} />;
}
