"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { MoreVertical, Search, UsersRound } from "lucide-react";
import type { FriendAction, FriendPerson } from "@semms/api";
import { useFriendAction, useFriends, useSearchFriends } from "@semms/api/react";
import { OnlineAvatar } from "@/components/ui/online-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

export function SocialHub() {
  return <Screen narrow><FriendsHub /></Screen>;
}

/** Search, requests, friends and blocked people. Shown on the Friends page and inside Profile. */
export function FriendsHub() {
  const friends = useFriends();
  if (friends.isPending) return <LoadingState variant="list" label="Loading friends…" lines={4} />;
  if (friends.isError) return <ErrorState error={friends.error} onRetry={() => void friends.refetch()} />;
  return <FriendsContent username={friends.data.username} people={friends.data.people} />;
}

function FriendsContent({ username, people }: { username: string; people: FriendPerson[] }) {
  const action = useFriendAction();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const results = useSearchFriends(query);
  const requests = people.filter((person) => person.state === "pending" && person.incoming);
  const accepted = people.filter((person) => person.state === "accepted").sort((a, b) => a.display_name.localeCompare(b.display_name));
  const sent = people.filter((person) => person.state === "pending" && !person.incoming);
  const blocked = people.filter((person) => person.state === "blocked");
  const busy = action.isPending;
  const act = (person: FriendPerson, value: FriendAction) => {
    setNotice("");
    action.mutate({ userId: person.user_id, action: value }, {
      onSuccess: () => {
        if (value === "accept") setNotice(`You and ${person.display_name} are now friends.`);
        if (value === "decline") setNotice(`Request from ${person.display_name} declined.`);
      },
    });
  };
  const list = (items: FriendPerson[], primary?: (person: FriendPerson) => ReactNode, hidePendingMenu = false) => <ul>{items.map((person) => (
    <li key={person.user_id}><PersonRow person={person} busy={busy} hidePendingMenu={hidePendingMenu} onAction={(value) => act(person, value)} primary={primary?.(person)} /></li>
  ))}</ul>;

  return (
    <>
      <Group>
        <form role="search" onSubmit={(event) => { event.preventDefault(); setQuery(search.trim().replace(/^@/, "")); }}>
          <label className="search-line">
            <span className="sr-only">Name or username</span>
            <Search size={18} aria-hidden />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); if (!event.target.value) setQuery(""); }} placeholder="Find people by name or username" minLength={3} maxLength={60} required type="search" enterKeyHint="search" />
          </label>
        </form>
        {username ? <p className="group-note">Classmates can find you as @{username}</p> : null}
        <InviteFriends />
      </Group>
      <InlineError error={results.error} />
      <InlineError error={action.error} />
      {notice ? <p role="status" className="screen-note">{notice}</p> : null}
      {query.length >= 3 && results.isFetching ? <p role="status" className="screen-note">Finding people…</p> : null}
      {query.length >= 3 && results.isSuccess ? (
        <Group title={results.data.people.length ? "Search results" : "No people found"} note={results.data.people.length ? undefined : "Try a different name or username."}>
          {list(results.data.people, (person) => <SearchState person={person} busy={busy} onAction={(value) => act(person, value)} />)}
        </Group>
      ) : null}
      {requests.length ? <Group title={`Requests (${requests.length})`}>
        {list(requests, (person) => <>
          <Button size="sm" disabled={busy} onClick={() => act(person, "accept")}>Accept</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => act(person, "decline")}>Decline</Button>
        </>, true)}
      </Group> : null}
      <Group title={accepted.length ? `Friends (${accepted.length})` : undefined}>
        {accepted.length
          ? list(accepted, (person) => <Button asChild size="sm" variant="outline"><Link href={`/battles?friend=${person.user_id}`}>Battle</Link></Button>)
          : <EmptyState title="No friends yet" description="Search for a classmate by name or username." />}
      </Group>
      {sent.length ? <Group title="Requests you sent">{list(sent, () => <RowValue>Waiting</RowValue>)}</Group> : null}
      {blocked.length ? <Group title="Blocked">{list(blocked)}</Group> : null}
    </>
  );
}

function InviteFriends() {
  const [notice, setNotice] = useState("");
  async function invite() {
    setNotice("");
    const url = `${window.location.origin}/sign-up`;
    try {
      if (navigator.share) await navigator.share({ title: "Join me on Senns", text: "Study with me on Senns.", url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice("Your invite link has been copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice(`Sharing is unavailable. Send this link instead: ${url}`);
    }
  }
  return <>
    <Row onClick={() => void invite()} lead={<IconLead icon={UsersRound} />} title="Invite friends to Senns" />
    {notice ? <p className="group-note pt-3" role="status">{notice}</p> : null}
  </>;
}

function SearchState({ person, busy, onAction }: { person: FriendPerson; busy: boolean; onAction: (value: FriendAction) => void }) {
  if (!person.state) return <Button size="sm" disabled={busy} onClick={() => onAction("request")}>Add</Button>;
  if (person.state === "pending" && person.incoming) return <Button size="sm" disabled={busy} onClick={() => onAction("accept")}>Accept</Button>;
  return <RowValue>{person.state === "pending" ? "Sent" : person.state === "accepted" ? "Friends" : "Blocked"}</RowValue>;
}

function PersonRow({ person, busy, onAction, primary, hidePendingMenu }: {
  person: FriendPerson;
  busy: boolean;
  onAction: (value: FriendAction) => void;
  primary?: ReactNode;
  hidePendingMenu: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const secondary: { label: string; action: FriendAction }[] = [
    ...(!hidePendingMenu && person.state === "pending" ? [{ label: person.incoming ? "Decline request" : "Cancel request", action: (person.incoming ? "decline" : "cancel") as FriendAction }] : []),
    ...(person.state === "accepted" ? [{ label: "Remove friend", action: "remove" as FriendAction }] : []),
    { label: person.state === "blocked" ? "Unblock" : "Block", action: person.state === "blocked" ? "unblock" : "block" },
  ];

  return (
    <div className="row person-row">
      <Link href={`/people/${person.user_id}`}>
        <OnlineAvatar name={person.display_name} path={person.avatar_path} size={40} online={person.online} />
        <span className="row-copy"><span className="row-title">{person.display_name}</span>{person.username ? <span className="row-sub">@{person.username}</span> : null}</span>
      </Link>
      <div className="row-buttons">{primary}</div>
      <div
        className="person-menu"
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setMenuOpen(false);
            event.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button type="button" aria-label={`More actions for ${person.display_name}`} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreVertical size={20} aria-hidden /></button>
        {menuOpen ? <div>{secondary.map((item) => (
          <button key={item.action} type="button" disabled={busy} onClick={() => { onAction(item.action); setMenuOpen(false); }}>{item.label}</button>
        ))}</div> : null}
      </div>
    </div>
  );
}
