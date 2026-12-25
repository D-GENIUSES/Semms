"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { type CourseAssignment, qk } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { FooterBar, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { useBeforeUnload } from "@/lib/hooks";

const dateText = (value: string) => new Date(value).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default function AssignmentPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const api = useSemmsApi();
  const list = useQuery({ queryKey: qk.assignments(), queryFn: api.listMyAssignments, staleTime: 30_000 });
  if (list.isPending) return <LoadingState label="Loading the assignment" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  const item = list.data.items.find((entry) => entry.id === assignmentId && entry.kind === "written");
  if (!item) return <Screen narrow><EmptyState title="This assignment isn't available" description="Your lecturer may have cancelled it." action={<Button asChild><Link href="/study/assignments">All assignments</Link></Button>} /></Screen>;
  return <WrittenAssignment key={item.id} item={item} />;
}

function WrittenAssignment({ item }: { item: CourseAssignment }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const draftKey = `senns:assignment-draft:${item.id}`;
  const saved = item.work?.body ?? "";
  // A draft stays on this device until it is handed in.
  const [body, setBody] = useState(() => { try { return localStorage.getItem(draftKey) ?? saved; } catch { return saved; } });
  const [closed] = useState(() => Date.parse(item.due_at) < Date.now());
  const changed = body.trim() !== saved.trim();
  useBeforeUnload(changed && body.trim().length > 0);
  const send = useMutation({
    mutationFn: () => api.submitAssignmentWork(item.id, body),
    onSuccess: (next) => {
      try { localStorage.removeItem(draftKey); } catch { /* Nothing to clear. */ }
      setBody(next.work?.body ?? body);
      void qc.invalidateQueries({ queryKey: ["semms", "assignments"] });
    },
  });
  const locked = closed || Boolean(item.work?.feedback);
  return <Screen narrow>
    <ScreenBar title={item.course_code ? `${item.course_code} assignment` : "Assignment"} back="/study/assignments" />
    <Group title={item.title}>
      <p className="group-note whitespace-pre-wrap">{item.instructions}</p>
      <Row className="detail-row" title="Due" trail={<RowValue>{dateText(item.due_at)}</RowValue>} />
      {item.work ? <Row className="detail-row" title="Handed in" trail={<RowValue>{dateText(item.work.submitted_at)}</RowValue>} /> : null}
    </Group>
    {item.work?.feedback ? <Group title="From your lecturer" padded><p className="whitespace-pre-wrap">{item.work.feedback}</p></Group> : null}
    {locked ? <Group title="Your work" padded>{item.work ? <p className="whitespace-pre-wrap">{item.work.body}</p> : <p className="text-ink-muted">The due date has passed and nothing was handed in. Speak to your lecturer.</p>}</Group> : <>
      <Group padded>
        <Field id="assignment-work" label="Your work" hint={item.work ? "You can change this until it is due or your lecturer replies." : "Type your answer or paste it in."}>
          <Textarea rows={12} maxLength={30_000} value={body} onChange={(event) => {
            setBody(event.target.value);
            try { localStorage.setItem(draftKey, event.target.value); } catch { /* The text is still on screen. */ }
          }} />
        </Field>
        <p role="status" className="text-sm text-ink-muted">{changed ? item.work ? "You have changes that are not handed in yet." : "Your draft is kept on this device until you hand it in." : item.work ? "Handed in. Your lecturer can see this." : null}</p>
        <InlineError error={send.error} />
      </Group>
      <FooterBar><Button disabled={!changed || !body.trim()} loading={send.isPending} onClick={() => send.mutate()}>{item.work ? "Hand in changes" : "Hand in"}</Button></FooterBar>
    </>}
  </Screen>;
}
