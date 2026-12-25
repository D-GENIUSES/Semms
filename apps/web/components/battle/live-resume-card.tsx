"use client";

import { Zap } from "lucide-react";
import Link from "next/link";
import type { LiveBattle } from "@semms/api";
import type { BattleState } from "@semms/core";
import { Button } from "@/components/ui/button";
import { IconLead, Row } from "@/components/ui/list";

const LIVE_STATE_COPY: Partial<Record<BattleState, { title: string; body: string; cta: string }>> = {
  waiting: { title: "Your challenge is open", body: "Share the invitation link with a classmate.", cta: "View" },
  ready: { title: "Your battle is about to start", body: "Confirm you're ready before the window closes.", cta: "Open" },
  countdown: { title: "Your battle is starting", body: "The timer is running. Rejoin to keep playing.", cta: "Rejoin" },
  active: { title: "Your battle is in progress", body: "The round is still running. Rejoin to keep playing.", cta: "Rejoin" },
};

/** Resume entry for the user's single live battle or queue slot. */
export function LiveResumeCard({ live }: { live: LiveBattle }) {
  const battle = live.battle;
  const queue = live.queue && live.queue.state === "waiting" ? live.queue : null;
  const copy = battle ? LIVE_STATE_COPY[battle.state] : null;
  if (battle && copy) {
    return (
      <ResumeCard
        title={copy.title}
        body={battle.course ? `${battle.course.code}. ${copy.body}` : copy.body}
        href={`/battles/${battle.battle_id}`}
        cta={copy.cta}
      />
    );
  }
  if (queue) {
    return <ResumeCard title="You're in the queue" body="We're still looking for an opponent." href="/battles/queue" cta="Return" />;
  }
  return null;
}

function ResumeCard({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <section className="group-box resume-card">
      <Row lead={<IconLead icon={Zap} tone="blue" />} title={title} sub={body} highlight trail={<Button asChild size="sm"><Link href={href}>{cta}</Link></Button>} />
    </section>
  );
}
