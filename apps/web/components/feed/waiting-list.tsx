"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { feedApi, feedKeys, type FeedReason, useFeedChange, type WaitingPost } from "@/lib/feed";
import { FeedPost } from "./feed-post";
import { ReasonDialog } from "./reason-dialog";

type Choice = { post: WaitingPost; decision: "approve" | "refuse" | "pass"; reason?: FeedReason; strike?: boolean };

/** Posts nobody has checked yet, oldest first. Administrators can also give a strike; approvers can pass a post on. */
export function WaitingList({ admin }: { admin: boolean }) {
  const client = useQueryClient();
  const waiting = useQuery({ queryKey: feedKeys.waiting, queryFn: feedApi.waiting, refetchInterval: 60_000 });
  const [refusing, setRefusing] = useState<WaitingPost | null>(null);
  const check = useFeedChange(async ({ post, decision, reason, strike }: Choice) => {
    if (strike && reason) await feedApi.decide(post.id, false, reason, true);
    else await feedApi.check(post.id, decision, reason ?? null);
    client.setQueryData<typeof waiting.data>(feedKeys.waiting, (old) => old && { total: old.total - 1, items: old.items.filter((item) => item.id !== post.id) });
    setRefusing(null);
  });

  if (waiting.isPending) return <LoadingState label="Loading posts to check" />;
  if (waiting.isError) return <ErrorState error={waiting.error} onRetry={() => void waiting.refetch()} />;
  const { items, total } = waiting.data;
  if (!items.length) return <EmptyState title="Nothing to check" description="New posts wait here until someone approves them." />;
  const busy = check.isPending ? check.variables.post.id : null;
  return <section aria-label="Posts waiting to be checked">
    {total > items.length ? <p className="feed-note">Showing the oldest {items.length} of {total}.</p> : null}
    {refusing ? null : <InlineError error={check.error} />}
    <ul className="feed-list">{items.map((post) => <li key={post.id}>
      <FeedPost post={post} extra={post.department}>
        {post.strikes ? <p className="feed-strikes">{post.strikes === 1 ? "1 strike so far" : `${post.strikes} strikes so far`}</p> : null}
        <div className="feed-actions">
          <Button size="sm" disabled={check.isPending} loading={busy === post.id && check.variables?.decision === "approve"} onClick={() => check.mutate({ post, decision: "approve" })}>Approve</Button>
          <Button size="sm" variant="outline" disabled={check.isPending} onClick={() => { check.reset(); setRefusing(post); }}>Refuse</Button>
          {admin ? null : <Button size="sm" variant="ghost" disabled={check.isPending} onClick={() => check.mutate({ post, decision: "pass" })}>Not sure, ask an admin</Button>}
        </div>
      </FeedPost>
    </li>)}</ul>
    {refusing ? <ReasonDialog title="Refuse this post" description={`${refusing.name} will see the reason.`} action="Refuse" strikes={admin ? refusing.strikes : null}
      loading={check.isPending} error={check.error} onClose={() => setRefusing(null)} onChoose={(reason, strike) => check.mutate({ post: refusing, decision: "refuse", reason, strike })} /> : null}
  </section>;
}
