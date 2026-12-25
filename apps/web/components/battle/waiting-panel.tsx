"use client";

import { Copy, Share2 } from "lucide-react";
import { useState } from "react";
import type { Battle } from "@semms/api";
import { formatCountdown } from "@semms/core";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CenterStage, FooterBar } from "@/components/ui/list";
import { LiveRegion } from "@/components/ui/misc";
import { InlineError } from "@/components/ui/states";
import { Versus } from "./versus";
import { useCanShare, useOrigin, useRefetchWhenDue } from "./hooks";

/** Creator's view of an open direct challenge: share link, expiry and cancel. */
export function WaitingPanel({
  battle,
  refetch,
  onCancel,
  cancelling,
  cancelError,
}: {
  battle: Battle;
  refetch: () => unknown;
  onCancel: () => void;
  cancelling: boolean;
  cancelError: unknown;
}) {
  const origin = useOrigin();
  const canShare = useCanShare();
  const remaining = useRefetchWhenDue(battle.invitation_expires_at, refetch);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const link = battle.invite_token && origin ? `${origin}/battles/invite/${battle.invite_token}` : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: "Senns battle", text: "I challenge you to a Senns battle!", url: link });
    } catch {
      // Dismissed share sheets reject; the link stays available to copy.
    }
  };

  const courses = battle.courses?.map((c) => c.code).join(", ") ?? battle.course?.code ?? "your courses";
  const me = battle.participants.find((p) => p.is_me);

  return <>
    <CenterStage>
      <Versus left={{ name: "You", path: me?.avatar_path }} waiting="Waiting" />
      <h2>Waiting for your opponent</h2>
      <p>{battle.invited_user_id ? "They have your challenge." : "Send the link to a classmate who takes the same course."} The battle starts when you are both ready.</p>
      <dl className="stat-strip stat-box">
        <div><dt>{battle.courses && battle.courses.length > 1 ? "courses" : "course"}</dt><dd>{courses}</dd></div>
        <div><dt>questions</dt><dd>{battle.round_count}</dd></div>
        <div><dt>expires in</dt><dd>{formatCountdown(remaining)}</dd></div>
      </dl>
      {battle.invite_token ? <div className="stage-form">
        <Field id="invite-link" label="Invite link" hint={battle.invited_user_id ? "Only your invited friend can accept this link." : "It works once, for a classmate in the same course."}>
          <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        </Field>
        <div className="flex gap-2 [&>*]:flex-1">
          <Button variant="outline" onClick={() => void copy()} disabled={!link}><Copy aria-hidden />{copyState === "copied" ? "Copied" : "Copy link"}</Button>
          {canShare ? <Button onClick={() => void share()} disabled={!link}><Share2 aria-hidden />Share</Button> : null}
        </div>
        {copyState === "failed" ? <Alert tone="warning">We couldn&apos;t copy automatically. Select the link above and copy it manually.</Alert> : null}
        <LiveRegion>{copyState === "copied" ? "Link copied" : ""}</LiveRegion>
      </div> : null}
      <InlineError error={cancelError} />
    </CenterStage>
    <FooterBar><Button variant="outline" onClick={onCancel} loading={cancelling}>Cancel challenge</Button></FooterBar>
  </>;
}
