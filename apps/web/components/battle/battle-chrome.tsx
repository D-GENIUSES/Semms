"use client";



import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import type { Battle } from "@semms/api";
import { COPY } from "@semms/core";
import { useAfter } from "./hooks";
import { FocusBar } from "@/components/shell/focus-shell";
import { ConfirmDialog } from "@/components/ui/dialog";
import { InlineError } from "@/components/ui/states";

/** Header while a battle is on screen. Closing a live battle asks first, because leaving forfeits it. */
export function BattleTopBar({
  battle,
  live,
  onLeave,
  connection,
}: {
  battle: Battle | undefined;
  live: boolean;
  onLeave: () => void;
  connection?: ReactNode;
}) {
  const playing = live && battle?.participants.length === 2;
  const finished = battle?.state === "finished" || battle?.state === "voided";
  const title = finished ? "Battle result" : battle?.course && !(battle.courses && battle.courses.length > 1) ? `${battle.course.code} battle` : "Battle";
  return (
    <FocusBar title={title} {...(playing ? { onClose: onLeave, closeLabel: "Forfeit battle" } : { closeHref: "/battles", closeLabel: "Back to Play" })}>
      {connection}
    </FocusBar>
  );
}

export function LeaveBattleDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  loading: boolean;
  error: unknown;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Forfeit this battle?"
      description={COPY.battle.leaveWarning}
      confirmLabel={loading ? "Forfeiting…" : "Forfeit battle"}
      cancelLabel="Stay"
      onConfirm={onConfirm}
      destructive
      loading={loading}
    >
      <InlineError error={error} />
    </ConfirmDialog>
  );
}

export function ReconnectBanner({ onRefresh, refreshing, offline = false, delayed = false }: { onRefresh: () => void; refreshing: boolean; offline?: boolean; delayed?: boolean }) {
  const persistent = useAfter(5000);
  if (!offline && !delayed && !persistent) return null;
  return <span role="status" className="inline-flex items-center text-xs text-ink-muted"><button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Connecting. Retry connection" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 focus-visible:outline-2 focus-visible:outline-brand-primary"><RefreshCw className="size-3.5" aria-hidden />Connecting…</button></span>;
}
