"use client";

import { Clock, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useProfile, useMyLiveBattle, usePuzzleLibrary, useLeaderboard } from "@semms/api/react";
import { formatNumber, formatXp } from "@semms/core";
import { InvitationsPanel } from "@/components/battle/invitations-panel";
import { LiveResumeCard } from "@/components/battle/live-resume-card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import type { PuzzleGame } from "@semms/core";
import { GameIcon } from "./game-icon";
import "./play.css";

const games: { game: PuzzleGame; name: string; copy: string }[] = [
  { game: "ayo", name: "Ayo", copy: "Sow the seeds and beat the computer" },
  { game: "lights", name: "Lights on", copy: "Light up every window in the hostel" },
  { game: "words", name: "Word hunt", copy: "Read the clue, then find the word" },
  { game: "pour", name: "Pour", copy: "Sort the colours into their tubes" },
  { game: "target", name: "Target", copy: "Use every number to make the target" },
  { game: "arrows", name: "Arrow maze", copy: "Clear the way, one arrow at a time" },
  { game: "pairs", name: "Pairs", copy: "Turn over cards and find the matches" },
];

export function PlayCatalog() {
  const profile = useProfile();
  return <PlayCatalogContent userId={profile.data?.id ?? ""} name={profile.data?.display_name ?? "You"} avatar={profile.data?.avatar_path} />;
}

function PlayCatalogContent({ userId, name, avatar }: { userId: string; name: string; avatar?: string | null }) {
  const library = usePuzzleLibrary(userId);
  const live = useMyLiveBattle();
  const board = useLeaderboard();
  const first = board.data?.pages[0];
  const league = first?.leagues.find(item => item.id === first.league_id);
  const run = library.data?.runs
    .filter(r => !r.completed && r.moves.length > 0 && library.data.levels.some(l => l.id === r.level_id))
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""))[0];

  const open = games.flatMap(item => {
    const levels = library.data?.levels.filter(l => l.game === item.game) ?? [];
    if (library.isSuccess && !levels.length) return [];
    const cleared = levels.filter(l => library.data?.progress.some(r => r.level_id === l.id)).length;
    const current = run ? levels.find(l => l.id === run.level_id) : undefined;
    return [{ ...item, total: levels.length, cleared, current }];
  });
  const featured = open.find(item => item.current) ?? open.find(item => item.cleared < item.total) ?? open[0];

  return (
    <Screen>
      {live.data ? <LiveResumeCard live={live.data} /> : null}
      <div className="screen-columns">
        <div className="screen-column">
          <Group title="Battle a classmate">
            <div className="group-body">
              <div className="battle-lead"><GameIcon game="battle" /><p className="text-ink-muted">Answer the same questions on a course you both take. The best score wins.</p></div>
              <Button asChild><Link href="/battles/lobby" prefetch={false}>Start a battle</Link></Button>
            </div>
            <InvitationsPanel />
            <Row href="/battles/history" lead={<IconLead icon={Clock} tone="amber" />} title="Battle history" sub="Your finished battles" />
            <Row href="/social" lead={<IconLead icon={Users} tone="teal" />} title="Friends" sub="Find people to battle" />
          </Group>
          {featured || library.isError ? <Group title="Games">
            {featured ? <Link className="games-first" href={featured.current ? `/play/${featured.game}?level=${featured.current.id}` : `/play/${featured.game}`} prefetch={false}>
              <GameIcon game={featured.game} size="lg" />
              <span className="games-first-text"><strong>{featured.name}</strong><span>{featured.copy}</span></span>
              <Button asChild><span>{featured.current ? `Continue level ${featured.current.ordinal}` : "Play"}</span></Button>
            </Link> : null}
            {open.length > 1 ? <div className="games-grid">
              {open.filter(item => item !== featured).map(item => <Link key={item.game} className="games-tile" href={`/play/${item.game}`} prefetch={false}>
                <GameIcon game={item.game} />
                <span><strong>{item.name}</strong><small>{item.total ? `${item.cleared} of ${item.total}` : ""}</small></span>
              </Link>)}
            </div> : null}
            {library.isError ? <p className="group-note">The games are not loading right now. <button type="button" className="text-action" onClick={() => void library.refetch()}>Try again</button></p> : null}
          </Group> : null}
        </div>
        <div className="screen-column">
          <Group title="Leaderboard" action={<Link href="/leaderboard">See all</Link>}>
            {first?.me
              ? <Row href="/leaderboard" highlight lead={<><span className="rank-number">{formatNumber(first.me.rank)}</span><Avatar name={name} path={avatar} size={40} /></>} title="You" sub={`${league?.name ?? "Your"} league`} trail={<RowValue strong>{formatXp(first.me.xp_total)}</RowValue>} />
              : <Row href="/leaderboard" lead={<IconLead icon={Trophy} tone="amber" />} title="See your league" sub="Earn XP to move up" />}
          </Group>
        </div>
      </div>
    </Screen>
  );
}
