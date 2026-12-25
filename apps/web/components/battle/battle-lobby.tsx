"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useHomeSummary, useMyLiveBattle } from "@semms/api/react";
import { COPY } from "@semms/core";
import { LiveResumeCard } from "@/components/battle/live-resume-card";
import { BattleRulesList } from "@/components/battle/rules-card";
import { BattleStartPanel } from "@/components/battle/start-panel";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

export default function BattleLobby() {
  return (
    <Screen narrow>
      <ScreenBar title="New battle" back="/battles" />
      <Suspense fallback={<LoadingState variant="lobby" label="Loading battles…" />}>
        <Lobby />
      </Suspense>
    </Screen>
  );
}

function Lobby() {
  const params = useSearchParams();
  const home = useHomeSummary();
  const live = useMyLiveBattle();
  const rules = (
    <section className="group-box">
      <details className="topic-group">
        <summary>
          <span className="row-copy"><span className="row-title">How battles work</span><span className="row-sub">Rules, timing and XP</span></span>
          <ChevronDown className="topic-chevron" size={20} aria-hidden />
        </summary>
        <div className="group-body"><p className="text-ink-muted">{COPY.battle.rewards}</p><BattleRulesList /></div>
      </details>
    </section>
  );

  return <>
    {live.data ? <LiveResumeCard live={live.data} /> : null}
    {home.isPending ? (
      <LoadingState variant="lobby" label="Loading your courses…" lines={2} />
    ) : home.isError ? (
      <ErrorState error={home.error} onRetry={() => void home.refetch()} />
    ) : home.data.enrolled_courses.length === 0 ? (
      <EmptyState
        title="Enroll in a course to battle"
        description="Battles use questions from your enrolled courses."
        action={
          <Button asChild>
            <Link href="/home">Browse courses</Link>
          </Button>
        }
      />
    ) : (
      <BattleStartPanel
        courses={home.data.enrolled_courses}
        initialOfferingId={params.get("offering")}
        initialFriendId={params.get("friend")}
        rules={rules}
      />
    )}
  </>;
}
