"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@semms/core";
import { AdminErrorState, AdminPageHeader } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { Switch } from "@/components/ui/switch";
import { FEED_REASONS, feedApi, feedKeys, type FeedReason, type FeedSettings, type ReportedPost, useFeedChange } from "@/lib/feed";
import { Posts } from "./feed-page";
import { FeedPost } from "./feed-post";
import { ReasonDialog } from "./reason-dialog";
import { WaitingList } from "./waiting-list";
import "./feed.css";

type Tab = "check" | "reported" | "live" | "settings";
const reasonLabel = (reason: string | null) => FEED_REASONS.find((item) => item.value === reason)?.label ?? "";

export function AdminFeed() {
  const [tab, setTab] = useState<Tab>("check");
  const waiting = useQuery({ queryKey: feedKeys.waiting, queryFn: feedApi.waiting });
  const reported = useQuery({ queryKey: feedKeys.reported, queryFn: feedApi.reported, refetchInterval: 60_000 });
  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "check", label: "To check", count: waiting.data?.total },
    { value: "reported", label: "Reported", count: reported.data?.total },
    { value: "live", label: "In the feed" },
    { value: "settings", label: "Settings" },
  ];
  return <div className="feed-admin">
    <AdminPageHeader title="Student feed" />
    <div className="feed-tabs" role="group" aria-label="Student feed sections">
      {tabs.map((item) => <button key={item.value} type="button" aria-pressed={tab === item.value} onClick={() => setTab(item.value)}>
        {item.label}{item.count ? <b>{item.count > 99 ? "99+" : item.count}</b> : null}
      </button>)}
    </div>
    {tab === "check" ? <WaitingList admin /> : tab === "reported" ? <ReportedList /> : tab === "live" ? <Posts admin /> : <Settings />}
  </div>;
}

/** Posts taken out of the feed by three reports, or passed on by an approver. */
function ReportedList() {
  const reported = useQuery({ queryKey: feedKeys.reported, queryFn: feedApi.reported });
  const [removing, setRemoving] = useState<ReportedPost | null>(null);
  const decide = useFeedChange(async ({ post, reason, strike }: { post: ReportedPost; reason?: FeedReason; strike?: boolean }) => {
    await feedApi.decide(post.id, !reason, reason ?? null, strike);
    setRemoving(null);
  });
  if (reported.isPending) return <LoadingState label="Loading reported posts" />;
  if (reported.isError) return <AdminErrorState error={reported.error} onRetry={() => void reported.refetch()} />;
  if (!reported.data.items.length) return <EmptyState title="No reported posts" description="A post comes here after three reports, or when an approver is not sure." />;
  return <section aria-label="Reported posts">
    {removing ? null : <InlineError error={decide.error} />}
    <ul className="feed-list">{reported.data.items.map((post) => {
      const reasons = Object.entries(post.reports).map(([reason, count]) => `${reasonLabel(reason)} (${count})`);
      return <li key={post.id}><FeedPost post={post}>
        <p className="feed-why">{[
          reasons.length ? `Reported: ${reasons.join(", ")}.` : "",
          post.passed_by ? `${post.passed_by} was not sure and asked an administrator.` : "",
          post.strikes ? `${post.strikes} ${post.strikes === 1 ? "strike" : "strikes"} so far.` : "",
        ].filter(Boolean).join(" ")}</p>
        <div className="feed-actions">
          <Button size="sm" disabled={decide.isPending} loading={decide.isPending && decide.variables.post.id === post.id && !decide.variables.reason} onClick={() => decide.mutate({ post })}>Put in the feed</Button>
          <Button size="sm" variant="outline" disabled={decide.isPending} onClick={() => { decide.reset(); setRemoving(post); }}>Remove</Button>
        </div>
      </FeedPost></li>;
    })}</ul>
    {removing ? <ReasonDialog title="Remove this post" description={`${removing.name} will see the reason.`} action="Remove" strikes={removing.strikes} loading={decide.isPending} error={decide.error}
      onClose={() => setRemoving(null)} onChoose={(reason, strike) => decide.mutate({ post: removing, reason, strike })} /> : null}
  </section>;
}

function Settings() {
  const settings = useQuery({ queryKey: feedKeys.settings, queryFn: feedApi.settings });
  if (settings.isPending) return <LoadingState label="Loading feed settings" />;
  if (settings.isError) return <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />;
  return <div className="feed-settings">
    {/* A new revision starts the form again from what is saved. */}
    <SettingsForm key={settings.data.revision} saved={settings.data} />
    <Approvers people={settings.data.approvers} />
    <Strikes strikes={settings.data.strikes} />
  </div>;
}

function SettingsForm({ saved }: { saved: FeedSettings }) {
  const [open, setOpen] = useState(saved.is_open);
  const [faculties, setFaculties] = useState(saved.faculty_ids);
  const [levels, setLevels] = useState(saved.level_ids);
  const [words, setWords] = useState(saved.words.join("\n"));
  const save = useFeedChange(() => feedApi.saveSettings({ is_open: open, faculty_ids: faculties, level_ids: levels, words: words.split("\n"), revision: saved.revision }));
  const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));
  const changed = open !== saved.is_open || !sameList(faculties, saved.faculty_ids) || !sameList(levels, saved.level_ids) || words !== saved.words.join("\n");
  return <form className="feed-settings" onSubmit={(event) => { event.preventDefault(); save.mutate(undefined); }}>
    <section>
      <div className="feed-switch"><h2>Feed is open</h2><Switch label="Feed is open" checked={open} onChange={setOpen} /></div>
      <p>When it is closed, only administrators can see it.</p>
    </section>
    <section>
      <h2>Who can use it</h2>
      <p>Leave everything empty for all students.</p>
      <Checks legend="Levels" options={saved.levels} value={levels} onChange={setLevels} />
      <Checks legend="Faculties" options={saved.faculties} value={faculties} onChange={setFaculties} />
    </section>
    <section>
      <Field id="feed-words" label="Blocked words" hint="One on each line. A star at the end also blocks longer forms of the word."><Textarea rows={6} value={words} spellCheck={false} onChange={(event) => setWords(event.target.value)} /></Field>
    </section>
    <InlineError error={save.error} />
    <Button type="submit" className="justify-self-start" disabled={!changed} loading={save.isPending}>Save settings</Button>
  </form>;
}

function Checks({ legend, options, value, onChange }: { legend: string; options: { id: string; name: string }[]; value: string[]; onChange: (next: string[]) => void }) {
  return <fieldset>
    <legend className="mb-1 font-semibold">{legend}</legend>
    <div className="feed-checks">{options.map((item) => <label key={item.id}>
      <input type="checkbox" className="check-box" checked={value.includes(item.id)} onChange={(event) => onChange(event.target.checked ? [...value, item.id] : value.filter((id) => id !== item.id))} />{item.name}
    </label>)}</div>
  </fieldset>;
}

function Approvers({ people }: { people: FeedSettings["approvers"] }) {
  const remove = useFeedChange((id: string) => feedApi.setApprover(id, false));
  return <section>
    <h2>Students who check posts</h2>
    <p>To add one, open the student in <Link className="font-semibold text-brand-primary" href="/admin/users">Users</Link> and turn on &ldquo;Checks student feed posts&rdquo;. Administrators can always check posts.</p>
    <InlineError error={remove.error} />
    {people.length ? <ul className="feed-people">{people.map((person) => <li key={person.user_id}>
      <div><strong>{person.name}</strong>{person.active ? null : <p>Cannot check posts right now, because of a strike or because the feed is closed to them.</p>}</div>
      <Button size="sm" variant="outline" disabled={remove.isPending} onClick={() => remove.mutate(person.user_id)}>Remove</Button>
    </li>)}</ul> : null}
  </section>;
}

function Strikes({ strikes }: { strikes: FeedSettings["strikes"] }) {
  const cancel = useFeedChange((id: string) => feedApi.cancelStrike(id));
  return <section>
    <h2>Strikes</h2>
    <p>One is a warning, two stop posting for a week, three stop it for good.</p>
    <InlineError error={cancel.error} />
    {strikes.length ? <ul className="feed-people">{strikes.map((strike) => <li key={strike.id}>
      <div><strong>{strike.name}</strong> ({strike.count} of 3)<p>{formatDate(strike.at)}. {reasonLabel(strike.reason)}: “{strike.body}”</p></div>
      <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate(strike.id)}>Cancel strike</Button>
    </li>)}</ul> : null}
  </section>;
}
