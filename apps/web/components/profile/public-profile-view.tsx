"use client";

import Link from "next/link";
import { Check, Search, Swords, Trophy, UserPlus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { type PublicProfile, isApiError } from "@semms/api";
import { useFriendAction, useFriends, useProfile, usePublicProfile, useSearchFriends } from "@semms/api/react";
import { formatNumber, XP_BADGES } from "@semms/core";
import { Avatar } from "@/components/ui/avatar";
import { OnlineAvatar } from "@/components/ui/online-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

export function PeopleSearch({ initialQuery = "" }: { initialQuery?: string }) {
  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery.trim().replace(/^@/, ""));
  const results = useSearchFriends(query);
  return <Screen narrow>
    <Group>
      <form role="search" onSubmit={event => { event.preventDefault(); setQuery(input.trim().replace(/^@/, "")); }}>
        <label className="search-line"><span className="sr-only">Name or username</span><Search size={18} aria-hidden /><Input value={input} onChange={event => setInput(event.target.value)} placeholder="Search by name or username" minLength={3} maxLength={60} required type="search" enterKeyHint="search" /></label>
      </form>
    </Group>
    {results.isFetching ? <LoadingState label="Finding people…" /> : results.isError ? <ErrorState error={results.error} onRetry={() => void results.refetch()} /> : query.length >= 3 && results.isSuccess ? <div aria-live="polite">
      {results.data.people.length
        ? <Group title={`${results.data.people.length} ${results.data.people.length === 1 ? "person" : "people"} found`}>{results.data.people.map(person => <Row key={person.user_id} href={`/people/${person.user_id}`} lead={<Avatar name={person.display_name} path={person.avatar_path} publicProfile size={40} />} title={person.display_name} sub={person.username ? `@${person.username}` : undefined} />)}</Group>
        : <Group><EmptyState title="No people found" description="Try a different name or username." /></Group>}
    </div> : <Group><EmptyState title="Find your classmates" description="Enter at least 3 letters of a name or username." /></Group>}
  </Screen>;
}

export function PublicProfileView({ userId }: { userId: string }) {
  const profile = usePublicProfile(userId);
  if (profile.isPending) return <LoadingState label="Loading public profile…" />;
  if (profile.isError) return isApiError(profile.error, "NOT_FOUND")
    ? <Screen narrow><EmptyState title="Profile unavailable" description="This profile is no longer available to view." /></Screen>
    : <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  return <PublicProfileContent profile={profile.data} actions={<ProfileFriendAction userId={profile.data.id} />} />;
}

function ProfileFriendAction({ userId }: { userId: string }) {
  const viewer = useProfile();
  const friends = useFriends();
  const action = useFriendAction();
  const person = friends.data?.people.find(item => item.user_id === userId);
  const ready = viewer.isSuccess && friends.isSuccess;
  if (viewer.data?.id === userId) return <Button asChild variant="outline"><Link href="/profile">Edit profile</Link></Button>;
  return <div className="public-actions">
    <div className="row-buttons">
      {person?.state === "accepted" ? <><Button variant="outline" disabled className="opacity-100"><Check size={18} aria-hidden />Friends</Button><Button asChild><Link href={`/battles?friend=${userId}`}><Swords size={18} aria-hidden />Battle</Link></Button></>
        : person?.state === "blocked" ? <span className="text-sm text-ink-muted">Unavailable</span>
        : person?.state === "pending" ? <>
          {person.incoming ? <Button loading={action.isPending} onClick={() => action.mutate({ userId, action: "accept" })}>Accept request</Button> : null}
          <Button variant="outline" loading={action.isPending} onClick={() => action.mutate({ userId, action: person.incoming ? "decline" : "cancel" })}>{person.incoming ? "Decline" : "Cancel request"}</Button>
        </> : <Button disabled={!ready} loading={action.isPending} onClick={() => action.mutate({ userId, action: "request" })}><UserPlus size={16} aria-hidden />Add friend</Button>}
    </div>
    <InlineError error={action.error ?? viewer.error ?? friends.error} />
    {action.isSuccess ? <p role="status" className="text-xs text-ink-muted">{action.variables?.action === "request" ? "Friend request sent" : "Friendship updated"}</p> : null}
  </div>;
}

/** Uses only the existing public-profile allowlist; no private progress is requested. */
export function PublicProfileContent({ profile: p, actions }: { profile: PublicProfile; actions?: ReactNode }) {
  const academic = [["University", p.university], ["Faculty", p.faculty], ["Department", p.department], ["Level", p.level]].filter(([, value]) => value);
  const joined = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(p.joined_at));
  return <Screen narrow>
    <Group>
      <div className="public-head">
        <OnlineAvatar name={p.display_name} path={p.avatar_path} size={96} online={p.online} variant="profile" />
        <h2>{p.display_name}</h2>
        {p.username ? <p>@{p.username}</p> : null}
        {p.department || p.level ? <p>{[p.department, p.level].filter(Boolean).join(", ")}</p> : null}
        {actions}
      </div>
      <dl className="stat-strip">
        {p.xp_total !== null ? <div><dt>XP</dt><dd>{formatNumber(p.xp_total)}</dd></div> : null}
        <div><dt>{p.badges.length === 1 ? "badge" : "badges"}</dt><dd>{p.badges.length}</dd></div>
      </dl>
    </Group>
    <Group title="Badges" note={p.badges.length ? undefined : "No badges yet."}>
      {p.badges.map(code => <Row key={code} lead={<IconLead icon={Trophy} tone="amber" />} title={XP_BADGES[code]?.title ?? "Badge"} />)}
    </Group>
    <Group title="Studies">
      {academic.map(([label, value]) => <Row key={label} className="detail-row" title={label} trail={<RowValue>{value}</RowValue>} />)}
      <Row className="detail-row" title="Joined" trail={<RowValue>{joined}</RowValue>} />
    </Group>
    <p className="screen-note text-center">Only information this person has chosen to share is shown.</p>
  </Screen>;
}
