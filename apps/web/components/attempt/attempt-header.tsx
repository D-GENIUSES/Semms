"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import type { Attempt } from "@semms/api";
import { ASSESSMENT_KIND_LABEL, COPY } from "@semms/core";
import { FocusBar } from "@/components/shell/focus-shell";
import { ConfirmDialog } from "@/components/ui/dialog";

export function AttemptHeader({ attempt, children }: { attempt: Attempt; children?: ReactNode }) {
  const router = useRouter();
  const [leaveOpen, setLeaveOpen] = useState(false);
  return <>
    <FocusBar title={attempt.title || ASSESSMENT_KIND_LABEL[attempt.kind]} onClose={() => setLeaveOpen(true)}>{children}</FocusBar>
    <ConfirmDialog
      open={leaveOpen}
      onOpenChange={setLeaveOpen}
      title="Leave this attempt?"
      description={COPY.learning.leaveAttempt}
      confirmLabel="Leave"
      cancelLabel="Stay"
      onConfirm={() => router.push(`/study/courses/${attempt.offering_id}`)}
    />
  </>;
}
