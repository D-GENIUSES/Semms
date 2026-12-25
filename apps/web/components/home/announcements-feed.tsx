"use client";

import Link from "next/link";
import { useState } from "react";
import { type Announcement, isApiError } from "@semms/api";
import { useMarkAnnouncementRead, useMyAnnouncements } from "@semms/api/react";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CourseTile } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

const DAY = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function daysAgo(sentAt: string) {
  return Math.round((startOfDay(new Date()) - startOfDay(new Date(sentAt))) / DAY);
}

function period(sentAt: string) {
  const days = daysAgo(sentAt);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return "This week";
  const date = new Date(sentAt);
  const now = new Date();
  if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) return "Earlier this month";
  return date.toLocaleDateString("en-GB", { month: "long", ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
}

function shortTime(sentAt: string) {
  const date = new Date(sentAt);
  const days = daysAgo(sentAt);
  if (days <= 1) return date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
  if (days < 7) return date.toLocaleDateString("en-GB", { weekday: "long" });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function Sender({ item }: { item: Announcement }) {
  return <>
    {item.course_code ? <CourseTile code={item.course_code} /> : <span className="notice-logo"><LogoMark /></span>}
    <span className="notice-from">
      <b>Senns</b>
      {item.course_code ? <span>For {item.course_code}</span> : null}
    </span>
  </>;
}

/** Posts the Senns admins sent to this student, newest first. */
export function AnnouncementsFeed() {
  const announcements = useMyAnnouncements();
  const markRead = useMarkAnnouncementRead();
  const [opened, setOpened] = useState<Announcement | null>(null);

  if (announcements.isPending) return <LoadingState variant="notifications" label="Loading announcements" />;
  // Until the database part is released there is nothing to list.
  if (announcements.isError && !isApiError(announcements.error, "NOT_FOUND")) return <ErrorState error={announcements.error} onRetry={() => void announcements.refetch()} />;

  const items = announcements.data?.announcements ?? [];
  if (!items.length) return <EmptyState title="No announcements yet" description="News from Senns will show here." />;

  const groups = new Map<string, Announcement[]>();
  for (const item of items) groups.set(period(item.sent_at), [...(groups.get(period(item.sent_at)) ?? []), item]);
  const open = (item: Announcement) => {
    setOpened(item);
    if (!item.read_at) markRead.mutate(item.id);
  };

  return <div className="notices">
    {items.some((item) => !item.read_at) ? <button type="button" className="text-action notices-read" disabled={markRead.isPending} onClick={() => markRead.mutate(undefined)}>Mark all read</button> : null}
    <InlineError error={markRead.error} />
    {[...groups].map(([label, group]) => <section key={label}>
      <h2>{label}</h2>
      <ul>
        {group.map((item) => <li key={item.id}>
          <button type="button" className="notice" data-unread={!item.read_at || undefined} onClick={() => open(item)}>
            <span className="notice-head">
              <Sender item={item} />
              <time dateTime={item.sent_at}>{shortTime(item.sent_at)}</time>
              {item.read_at ? null : <span className="unread-dot" role="img" aria-label="Unread" />}
            </span>
            <strong>{item.title}</strong>
            <span className="notice-text">{item.body}</span>
          </button>
        </li>)}
      </ul>
    </section>)}
    <Dialog open={opened !== null} onOpenChange={(value) => { if (!value) setOpened(null); }}>
      {opened ? <DialogContent aria-describedby={undefined}>
        <div className="notice-head"><Sender item={opened} /></div>
        <DialogTitle>{opened.title}</DialogTitle>
        <p className="notice-full">{opened.body}</p>
        <p className="notice-date">{new Date(opened.sent_at).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true })}</p>
        {opened.target?.startsWith("/") && !opened.target.startsWith("//") ? <Button asChild block><Link href={opened.target}>Open</Link></Button> : null}
      </DialogContent> : null}
    </Dialog>
  </div>;
}
