"use client";

import { useQuery } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { InlineError } from "@/components/ui/states";
import type { ManagedUser } from "@/lib/admin-users-api";
import { feedApi, feedKeys, useFeedChange } from "@/lib/feed";

/** Lets one student check posts before they go into the student feed. Not a role. */
export function AdminFeedApprover({ user, disabled }: { user: ManagedUser; disabled: boolean }) {
  const settings = useQuery({ queryKey: feedKeys.settings, queryFn: feedApi.settings });
  const change = useFeedChange((allowed: boolean) => feedApi.setApprover(user.id, allowed));
  const allowed = settings.data?.approvers.some((item) => item.user_id === user.id) ?? false;
  return <section className="mt-2 flex flex-col gap-3 border-t border-line pt-4">
    <div className="flex items-center justify-between gap-4">
      <h3 className="font-bold">Checks student feed posts</h3>
      <Switch label="Checks student feed posts" checked={change.isPending ? change.variables : allowed} disabled={disabled || change.isPending || !settings.data || (Boolean(user.deactivated_at) && !allowed)} onChange={(next) => change.mutate(next)} />
    </div>
    <p className="text-sm text-ink-muted">They can approve or refuse other students&apos; posts. Only administrators deal with reports and strikes.</p>
    <InlineError error={settings.error ?? change.error} />
  </section>;
}
