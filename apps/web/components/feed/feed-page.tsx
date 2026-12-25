"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { MoreVertical, PenLine } from "lucide-react";
import { useState } from "react";
import { newRequestKey } from "@semms/api";
import { formatDate, formatRelative } from "@semms/core";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, ConfirmDialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { Screen, StatusPill, type Tone } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { FEED_POST_LIMIT, FEED_REASONS, feedApi, feedKeys, type FeedItem, type FeedReason, type FeedStatus, type MyFeed, type MyFeedPost, useFeedChange, useMyFeed } from "@/lib/feed";
import { FeedPost } from "./feed-post";
import { ReasonDialog } from "./reason-dialog";
import { WaitingList } from "./waiting-list";
import "./feed.css";

type OpenFeed = Extract<MyFeed, { open: true }>;
type Tab = "feed" | "mine" | "check";

export function FeedPage() {
  const me = useMyFeed();
  const [tab, setTab] = useState<Tab>("feed");
  if (me.isPending) return <LoadingState label="Loading the feed" />;
  if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
  if (!me.data.open) return <EmptyState title="The feed is not open yet" description="It is not open to your level or faculty right now." />;
  const feed = me.data;
  const tabs: { value: Tab; label: string; count?: number | null }[] = [
    { value: "feed", label: "All posts" },
    ...(feed.is_student ? [{ value: "mine" as const, label: "My posts" }] : []),
    ...(feed.can_check ? [{ value: "check" as const, label: "To check", count: feed.waiting }] : []),
  ];
  const shown = tabs.some((item) => item.value === tab) ? tab : "feed";
  return <Screen narrow className="feed-screen">
    {tabs.length > 1 ? <div className="feed-tabs" role="group" aria-label="Feed sections">
      {tabs.map((item) => <button key={item.value} type="button" aria-pressed={shown === item.value} onClick={() => setTab(item.value)}>
        {item.label}{item.count ? <b>{item.count > 99 ? "99+" : item.count}</b> : null}
      </button>)}
    </div> : null}
    {shown === "check" ? <WaitingList admin={feed.is_admin} /> : shown === "mine" ? <MyPosts feed={feed} /> : <>
      {feed.is_student ? <Composer feed={feed} /> : null}
      <Posts admin={feed.is_admin} />
    </>}
  </Screen>;
}

/** Why this student cannot write right now, or null when they can. */
function closedReason(feed: OpenFeed) {
  if (feed.stopped) return "You can no longer post, because three of your posts broke the rules. You can still read the feed.";
  if (feed.paused_until) return `You can post again on ${formatDate(feed.paused_until)}, because two of your posts broke the rules.`;
  if (feed.posts_left < 1) return "You have used your two posts for today. You can post again tomorrow.";
  return null;
}

function Composer({ feed }: { feed: OpenFeed }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  // One key for one post, so a repeated tap or a lost reply never posts twice.
  const [requestKey, setRequestKey] = useState(newRequestKey);
  const post = useFeedChange(async () => {
    const result = await feedApi.post(body, requestKey);
    setSent(result.status === "live" ? "Your post is in the feed." : "Sent. It will show here once it is approved.");
    setBody("");
    setRequestKey(newRequestKey());
    setOpen(false);
  });
  const closed = closedReason(feed);
  const trusted = feed.good_posts >= feed.good_posts_needed;
  const left = FEED_POST_LIMIT - body.trim().length;
  return <>
    {sent ? <p role="status" className="feed-note">{sent}</p> : null}
    {closed ? sent ? null : <p className="feed-note">{closed}</p>
      : <button type="button" className="feed-write" onClick={() => { post.reset(); setSent(null); setOpen(true); }}><PenLine size={20} strokeWidth={1.9} aria-hidden />Share something useful</button>}
    <Dialog open={open} onOpenChange={(next) => { if (!post.isPending) setOpen(next); }}>
      <DialogContent>
        <DialogTitle>New post</DialogTitle>
        <DialogDescription>{trusted ? "Your name and level show on it." : "Your name and level show on it. Someone checks it before other students see it."}</DialogDescription>
        <form className="feed-form" onSubmit={(event) => { event.preventDefault(); post.mutate(undefined); }}>
          <Textarea aria-label="Your post" autoFocus rows={6} value={body} onChange={(event) => setBody(event.target.value)} placeholder="A tip, a question or news for other students" />
          <p>{left < 0 ? <span className="text-danger" role="status">{-left} characters too many</span> : left <= 100 ? `${left} characters left` : "No links or phone numbers"}</p>
          <InlineError error={post.error} />
          <DialogFooter><Button type="submit" loading={post.isPending} disabled={!body.trim() || left < 0}>Post</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}

/** The posts themselves, newest first. Also shown to administrators in the admin area. */
export function Posts({ admin }: { admin: boolean }) {
  const list = useInfiniteQuery({
    queryKey: feedKeys.list,
    queryFn: ({ pageParam }) => feedApi.list(pageParam),
    initialPageParam: undefined as { at: string; id: string } | undefined,
    getNextPageParam: (page) => { const last = page.items.at(-1); return page.more && last ? { at: last.at, id: last.id } : undefined; },
    staleTime: 30_000,
  });
  const [target, setTarget] = useState<{ post: FeedItem; action: "report" | "remove" | "delete" } | null>(null);
  const [notice, setNotice] = useState("");
  const change = useFeedChange(async ({ reason, strike }: { reason?: FeedReason; strike?: boolean }) => {
    if (!target) return;
    if (target.action === "delete") await feedApi.remove(target.post.id);
    else if (target.action === "remove") await feedApi.decide(target.post.id, false, reason ?? null, strike);
    else await feedApi.report(target.post.id, reason!);
    setNotice(target.action === "report" ? "Thanks. Your report was sent." : target.action === "remove" ? "The post was removed." : "Your post was deleted.");
    setTarget(null);
  });
  const choose = (post: FeedItem, action: "report" | "remove" | "delete") => { change.reset(); setNotice(""); setTarget({ post, action }); };

  if (list.isPending) return <LoadingState label="Loading posts" />;
  if (list.isError && !list.data) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  const items = list.data.pages.flatMap((page) => page.items);
  return <>
    {notice ? <p role="status" className="feed-note">{notice}</p> : null}
    {items.length ? <ul className="feed-list">{items.map((post) => <li key={post.id}>
      <FeedPost post={post} menu={<PostMenu name={post.name} items={[
        ...(post.mine ? [{ label: "Delete", onChoose: () => choose(post, "delete") }] : []),
        ...(admin ? [{ label: "Remove from feed", onChoose: () => choose(post, "remove") }] : []),
        ...(!post.mine && !admin ? [{ label: post.reported ? "Reported" : "Report", disabled: post.reported, onChoose: () => choose(post, "report") }] : []),
      ]} />} />
    </li>)}</ul> : <EmptyState title="No posts yet" description="Be the first to share something useful." />}
    {list.hasNextPage ? <Button variant="outline" className="feed-more" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>Show older posts</Button> : null}
    {target?.action === "delete" ? <ConfirmDialog open onOpenChange={(open) => { if (!open) setTarget(null); }} title="Delete your post?" description="It still counts as one of today's two posts." confirmLabel="Delete" destructive loading={change.isPending} onConfirm={() => change.mutate({})}><InlineError error={change.error} /></ConfirmDialog> : null}
    {target && target.action !== "delete" ? <ReasonDialog
      title={target.action === "report" ? "Report this post" : "Remove this post"}
      description={target.action === "report" ? "The writer will not know it was you." : `${target.post.name} will see the reason.`}
      action={target.action === "report" ? "Send report" : "Remove"} strikes={target.action === "remove" ? target.post.strikes : null} loading={change.isPending} error={change.error}
      onClose={() => setTarget(null)} onChoose={(reason, strike) => change.mutate({ reason, strike })} /> : null}
  </>;
}

function PostMenu({ name, items }: { name: string; items: { label: string; disabled?: boolean; onChoose: () => void }[] }) {
  const [open, setOpen] = useState(false);
  return <div className="person-menu"
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); event.currentTarget.querySelector("button")?.focus(); } }}>
    <button type="button" aria-label={`More actions for ${name}'s post`} aria-expanded={open} onClick={() => setOpen(!open)}><MoreVertical size={20} aria-hidden /></button>
    {open ? <div>{items.map((item) => <button key={item.label} type="button" disabled={item.disabled} onClick={() => { setOpen(false); item.onChoose(); }}>{item.label}</button>)}</div> : null}
  </div>;
}

const STATUS: Record<FeedStatus, { label: string; tone: Tone }> = {
  waiting: { label: "Waiting for approval", tone: "grey" },
  live: { label: "In the feed", tone: "green" },
  refused: { label: "Not approved", tone: "red" },
  hidden: { label: "Being checked", tone: "grey" },
  removed: { label: "Removed", tone: "red" },
};

function MyPosts({ feed }: { feed: OpenFeed }) {
  const [deleting, setDeleting] = useState<MyFeedPost | null>(null);
  const remove = useFeedChange(async (id: string) => { await feedApi.remove(id); setDeleting(null); });
  const trusted = feed.good_posts >= feed.good_posts_needed;
  return <>
    <p className="feed-note">{feed.stopped || feed.paused_until ? closedReason(feed)
      : feed.strikes ? "One of your posts broke the rules. If it happens again, you cannot post for a week."
        : trusted ? "You have earned posting without waiting." : `${feed.good_posts} of ${feed.good_posts_needed} good posts. After that, your posts go up straight away.`}</p>
    {feed.mine.length ? <ul className="feed-list">{feed.mine.map((post) => {
      const why = FEED_REASONS.find((item) => item.value === post.reason)?.told;
      return <li key={post.id}><article className="feed-post">
        <header><StatusPill tone={STATUS[post.status].tone}>{STATUS[post.status].label}</StatusPill><time dateTime={post.at}>{formatRelative(post.at)}</time></header>
        <p>{post.body}</p>
        {why ? <p className="feed-why">{why}{post.strike ? " You got a strike for it." : ""}</p> : null}
        {post.status === "waiting" || post.status === "live" ? <button type="button" className="text-action" onClick={() => { remove.reset(); setDeleting(post); }}>Delete</button> : null}
      </article></li>;
    })}</ul> : <EmptyState title="You have not posted yet" />}
    <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete your post?" description="It still counts as one of your two posts for that day." confirmLabel="Delete" destructive loading={remove.isPending} onConfirm={() => { if (deleting) remove.mutate(deleting.id); }}><InlineError error={remove.error} /></ConfirmDialog>
  </>;
}
