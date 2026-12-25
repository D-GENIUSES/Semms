"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ListChecks, PenLine } from "lucide-react";
import { useParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { type AssignmentWork, type CourseAssignment, qk } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Group, IconLead, Row, RowValue } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { ErrorState, InlineError, LoadingState } from "@/components/ui/states";
import { getBrowserSupabase } from "@/lib/supabase/browser";

type Target = { kind: "lesson" | "practice"; id: string; title: string };
type Kind = "content" | "written";
const icons = { lesson: BookOpen, practice: ListChecks, written: PenLine };
const kindNames = { lesson: "Lesson", practice: "Practice", written: "Written work" };
const dateText = (value: string) => new Date(value).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default function ManageCourseAssignments() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const api = useSemmsApi();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: qk.assignments(offeringId), queryFn: () => api.listAssignments(offeringId) });
  const [open, setOpen] = useState<CourseAssignment | null>(null);
  const [cancelling, setCancelling] = useState<CourseAssignment | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["semms", "assignments"] });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await getBrowserSupabase().rpc("cancel_light_assignment_v1", { p_assignment_id: id });
      if (error) throw new Error("Could not cancel this assignment. Try again.");
    },
    onSuccess: () => { setCancelling(null); setOpen(null); void refresh(); },
  });
  return <section className="space-y-5">
    <NewAssignment offeringId={offeringId} onCreated={refresh} />
    {list.isPending ? <LoadingState label="Loading assignments" /> : list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} /> :
      <Group title="Given to students">
        {list.data.items.length ? list.data.items.map((item) => <Row
          key={item.id}
          onClick={() => setOpen(item)}
          lead={<IconLead icon={icons[item.kind]} tone={item.status === "active" ? "blue" : "grey"} />}
          title={item.title}
          sub={`${kindNames[item.kind]}, due ${dateText(item.due_at)}`}
          trail={<RowValue strong={item.kind === "written" && item.status === "active"}>{item.status !== "active" ? "Cancelled" : item.kind === "written" ? `${item.work_count ?? 0} handed in` : "Open"}</RowValue>}
        />) : <p className="group-note">Nothing yet. What you give appears here and on your students&apos; Assignments page.</p>}
      </Group>}
    <Dialog open={Boolean(open)} onOpenChange={(next) => { if (!next) setOpen(null); }}>
      {open ? <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>{open.title}</DialogTitle>
        <DialogDescription>{kindNames[open.kind]}, due {dateText(open.due_at)}</DialogDescription>
        {open.instructions ? <p className="whitespace-pre-wrap">{open.instructions}</p> : null}
        {open.kind === "written" ? <HandedIn assignmentId={open.id} /> : null}
        <DialogFooter>
          {open.status === "active" ? <Button variant="outline" onClick={() => setCancelling(open)}>Cancel assignment</Button> : null}
          <Button onClick={() => setOpen(null)}>Close</Button>
        </DialogFooter>
      </DialogContent> : null}
    </Dialog>
    <ConfirmDialog open={Boolean(cancelling)} onOpenChange={(next) => { if (!next) { setCancelling(null); cancel.reset(); } }} title="Cancel this assignment?"
      description={cancel.error ? cancel.error.message : "Students no longer see it. Work already handed in stays here."} confirmLabel="Cancel assignment" loading={cancel.isPending} onConfirm={() => { if (cancelling) cancel.mutate(cancelling.id); }} />
  </section>;
}

function NewAssignment({ offeringId, onCreated }: { offeringId: string; onCreated: () => Promise<void> }) {
  const api = useSemmsApi();
  const [kind, setKind] = useState<Kind>("written");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [target, setTarget] = useState("");
  const [due, setDue] = useState("");
  const targets = useQuery({
    queryKey: [...qk.assignments(offeringId), "targets"],
    enabled: kind === "content",
    queryFn: async () => {
      const { data, error } = await getBrowserSupabase().rpc("get_light_assignment_targets_v1", { p_offering_id: offeringId });
      if (error) throw new Error("Couldn't load the lessons for this course.");
      return (data?.items ?? []) as Target[];
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const date = new Date(due);
      if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) throw new Error("Choose a due date that hasn't passed.");
      if (kind === "written") { await api.createWrittenAssignment({ offeringId, title, instructions, dueAt: date.toISOString() }); return; }
      const chosen = targets.data?.find((item) => `${item.kind}:${item.id}` === target);
      if (!chosen) throw new Error("Choose a lesson or practice set.");
      const { error } = await getBrowserSupabase().rpc("create_light_assignment_v1", {
        p_offering_id: offeringId, p_title: title.trim(), p_due_at: date.toISOString(),
        p_lesson_id: chosen.kind === "lesson" ? chosen.id : null, p_assessment_version_id: chosen.kind === "practice" ? chosen.id : null,
      });
      if (error) throw new Error("Could not give this assignment. Check the date and try again.");
    },
    onSuccess: () => { setTitle(""); setInstructions(""); setTarget(""); setDue(""); void onCreated(); },
  });
  const ready = title.trim() && due && (kind === "written" ? instructions.trim() : target);
  return <form onSubmit={(event: FormEvent) => { event.preventDefault(); create.mutate(); }}>
    <Group title="New assignment" padded>
      <Segmented name="assignment-kind" legend="Kind of assignment" equalWidth value={kind} onChange={(next) => { setKind(next as Kind); create.reset(); }} options={[{ value: "written", label: "Written work" }, { value: "content", label: "Lesson or practice" }]} />
      <Field id="assignment-title" label="Title"><Input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
      {kind === "written"
        ? <Field id="assignment-instructions" label="What should students do?" hint="Students type or paste their work on Senns, and you can reply to each one."><Textarea required rows={5} maxLength={8000} value={instructions} onChange={(event) => setInstructions(event.target.value)} /></Field>
        : <Field id="assignment-target" label="Lesson or practice" hint={targets.data && !targets.data.length ? "This course has no published lessons or practice sets yet." : undefined} error={targets.error?.message}>
          <NativeSelect required value={target} onChange={(event) => setTarget(event.target.value)}>
            <option value="">{targets.isPending ? "Loading" : "Choose one"}</option>
            {targets.data?.map((item) => <option key={`${item.kind}:${item.id}`} value={`${item.kind}:${item.id}`}>{kindNames[item.kind]}: {item.title}</option>)}
          </NativeSelect>
        </Field>}
      <Field id="assignment-due" label="Due"><Input required type="datetime-local" value={due} onChange={(event) => setDue(event.target.value)} /></Field>
      <InlineError error={create.error} />
      <p role="status" className="text-sm text-ink-muted">{create.isSuccess && !ready ? "Given. Your students can see it now." : ""}</p>
      <Button type="submit" className="self-start" loading={create.isPending} disabled={!ready}>Give to students</Button>
    </Group>
  </form>;
}

function HandedIn({ assignmentId }: { assignmentId: string }) {
  const api = useSemmsApi();
  const work = useQuery({ queryKey: ["semms", "assignment-work", assignmentId], queryFn: () => api.listAssignmentWork(assignmentId), staleTime: 0 });
  if (work.isPending) return <LoadingState label="Loading handed-in work" />;
  if (work.isError) return <ErrorState error={work.error} onRetry={() => void work.refetch()} />;
  if (!work.data.items.length) return <p className="text-ink-muted">Nobody has handed in work yet.</p>;
  return <ul className="divide-y divide-line">{work.data.items.map((item) => <StudentWork key={item.student_id} assignmentId={assignmentId} item={item} />)}</ul>;
}

function StudentWork({ assignmentId, item }: { assignmentId: string; item: AssignmentWork }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const [reply, setReply] = useState(item.feedback ?? "");
  const send = useMutation({
    mutationFn: () => api.replyAssignmentWork({ assignmentId, studentId: item.student_id, feedback: reply }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["semms", "assignment-work", assignmentId] }),
  });
  return <li className="py-3"><details>
    <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span className="min-w-0"><strong className="block">{item.student_name}</strong><span className="text-sm text-ink-muted">{[item.matric_number, dateText(item.submitted_at)].filter(Boolean).join(", ")}</span></span>
      <RowValue strong={!item.feedback}>{item.feedback ? "Replied" : "Read"}</RowValue>
    </summary>
    <p className="my-3 whitespace-pre-wrap">{item.body}</p>
    <Field id={`reply-${item.student_id}`} label="Your reply" hint="After you reply, the student can no longer change this work."><Textarea rows={3} maxLength={4000} value={reply} onChange={(event) => setReply(event.target.value)} /></Field>
    <InlineError error={send.error} />
    <Button size="sm" className="mt-2" loading={send.isPending} disabled={!reply.trim() || reply.trim() === item.feedback} onClick={() => send.mutate()}>{item.feedback ? "Change reply" : "Send reply"}</Button>
  </details></li>;
}
