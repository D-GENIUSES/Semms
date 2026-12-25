"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { InlineError } from "@/components/ui/states";
import { FEED_REASONS, type FeedReason } from "@/lib/feed";

/** What the next strike does, for the administrator about to give it. */
function strikeEffect(strikes: number) {
  if (strikes === 0) return "First strike: a warning.";
  if (strikes === 1) return "Second strike: no posting for a week.";
  return "Third strike: no more posting.";
}

/** Asks what is wrong with a post before reporting, refusing or removing it. */
export function ReasonDialog({ title, description, action, strikes, loading, error, onClose, onChoose }: {
  title: string; description?: string; action: string;
  /** The writer's strikes so far. Leave out where a strike cannot be given. */
  strikes?: number | null;
  loading: boolean; error: unknown; onClose: () => void; onChoose: (reason: FeedReason, strike: boolean) => void;
}) {
  const name = useId();
  const [reason, setReason] = useState<FeedReason | null>(null);
  const [strike, setStrike] = useState(false);
  return <Dialog open onOpenChange={(open) => { if (!open && !loading) onClose(); }}>
    <DialogContent {...(description ? {} : { "aria-describedby": undefined })}>
      <DialogTitle>{title}</DialogTitle>
      {description ? <DialogDescription>{description}</DialogDescription> : null}
      <fieldset className="feed-reasons" disabled={loading}>
        <legend className="sr-only">What is wrong with it?</legend>
        {FEED_REASONS.map((item) => <label key={item.value}>
          <input type="radio" name={name} checked={reason === item.value} onChange={() => setReason(item.value)} />{item.label}
        </label>)}
      </fieldset>
      {typeof strikes === "number" ? <label className="feed-strike">
        <input type="checkbox" className="check-box" checked={strike} disabled={loading} onChange={(event) => setStrike(event.target.checked)} />
        <span><strong>Give a strike</strong><small>{strikeEffect(strikes)}</small></span>
      </label> : null}
      <InlineError error={error} />
      <DialogFooter>
        <DialogClose asChild><Button variant="outline" disabled={loading}>Cancel</Button></DialogClose>
        <Button disabled={!reason} loading={loading} onClick={() => { if (reason) onChoose(reason, strike); }}>{action}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
