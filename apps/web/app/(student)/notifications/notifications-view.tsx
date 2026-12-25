"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { Notification } from "@semms/api";
import { useClearNotifications, useMarkNotificationRead, useNotifications } from "@semms/api/react";
import { formatDateTime, formatRelative } from "@semms/core";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { Group, IconLead, Row, Screen } from "@/components/ui/list";
import { ScreenActions } from "@/components/shell/screen-bar";
import { InvitationsPanel } from "@/components/battle/invitations-panel";

function internalTarget(target: string | null): string | null {
  return target && target.startsWith("/") && !target.startsWith("//") ? target : null;
}

function NotificationItem({ item, onOpen }: { item: Notification; onOpen: (item: Notification) => void }) {
  const unread = item.read_at === null;
  const target = internalTarget(item.safe_target);
  return <Row
    onClick={target || unread ? () => onOpen(item) : undefined}
    highlight={unread}
    className="inbox-item"
    lead={<IconLead icon={Bell} tone={unread ? "amber" : "grey"} />}
    title={item.body}
    sub={<time dateTime={item.created_at} title={formatDateTime(item.created_at)}>{formatRelative(item.created_at)}{!target && unread ? <span className="sr-only">. Mark as read</span> : null}</time>}
    trail={unread ? <span className="unread-dot" role="img" aria-label="Unread" /> : target ? undefined : null}
  />;
}

export function NotificationsView({ settings }: { settings?: ReactNode }) {
  const router = useRouter();
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const clear = useClearNotifications();

  useEffect(() => {
    const nextExpiry = notifications.data?.reduce((soonest, item) => {
      const expiry = Date.parse(item.expires_at);
      return expiry < soonest ? expiry : soonest;
    }, Number.POSITIVE_INFINITY);
    if (!nextExpiry || !Number.isFinite(nextExpiry)) return;
    const timer = window.setTimeout(() => void notifications.refetch(), Math.max(0, nextExpiry - Date.now() + 250));
    return () => window.clearTimeout(timer);
  }, [notifications.data, notifications.refetch]);

  const items = notifications.data ?? [];
  const unreadCount = items.filter((n) => n.read_at === null).length;
  const open = (item: Notification) => {
    if (item.read_at === null) markRead.mutate({ notificationId: item.id });
    const target = internalTarget(item.safe_target);
    if (target) router.push(target);
  };

  return <Screen narrow>
    {items.length > 0 ? <ScreenActions><button type="button" disabled={clear.isPending} onClick={() => clear.mutate()}>Clear</button></ScreenActions> : null}
    <InlineError error={markRead.error} />
    <InlineError error={clear.error} />
    <InvitationsPanel />
    {notifications.isPending ? <LoadingState variant="notifications" label="Loading notifications…" /> : null}
    {notifications.isError ? <ErrorState error={notifications.error} onRetry={() => void notifications.refetch()} /> : null}
    {notifications.isSuccess && items.length === 0 ? <Group><EmptyState title="You're up to date" description="Updates about your courses, battles and account show here." /></Group> : null}
    {items.length > 0 ? <Group title={unreadCount > 0 ? `${unreadCount} new` : "Earlier"} action={unreadCount > 0 ? <button type="button" disabled={markRead.isPending} onClick={() => markRead.mutate({ all: true })}>Mark all read</button> : null}>
      <ul>{items.map((item) => <li key={item.id}><NotificationItem item={item} onOpen={open} /></li>)}</ul>
    </Group> : null}
    {settings}
  </Screen>;
}
