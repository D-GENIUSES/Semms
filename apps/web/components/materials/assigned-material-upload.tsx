"use client";

import { FileText, Lock } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { CenterStage, FooterBar, Group, IconLead, Row, Screen, StatusPill } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { MAX_UPLOAD_BYTES, materialUploadsApi, UPLOAD_ACCEPT, uploadMaterial } from "@/lib/material-uploads";

const NEW_TOPIC = "new";
const STATUS = {
  pending: { label: "Waiting", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Not approved", tone: "red" },
} as const;

export function AssignedMaterialUpload({ offeringId }: { offeringId: string }) {
  const access = useQuery({ queryKey: ["material-upload-access", offeringId], queryFn: () => materialUploadsApi.access(offeringId), retry: false });
  const id = access.data?.offering_id;
  const allowed = access.data?.allowed === true;
  const course = useQuery({ queryKey: ["material-upload-topics", id], queryFn: () => materialUploadsApi.curriculum(id!), enabled: allowed });
  const files = useQuery({ queryKey: ["material-upload-files", id], queryFn: () => materialUploadsApi.submissions(id), enabled: allowed });

  const [topic, setTopic] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const back = `/study/courses/${id ?? offeringId}/materials`;

  if (access.isPending) return <LoadingState label="Checking your upload access…" />;
  if (access.isError) return <ErrorState error={access.error} onRetry={() => void access.refetch()} />;
  if (!allowed) {
    return (
      <Screen narrow>
        <ScreenBar title="Upload material" back={back} />
        <CenterStage>
          <span className="stage-icon"><Lock size={38} strokeWidth={1.8} aria-hidden /></span>
          <h2>Uploads are not open to this account</h2>
          <p>An administrator chooses who can upload materials for each course.</p>
        </CenterStage>
        <FooterBar><Button asChild><Link href={back}>Back to course material</Link></Button></FooterBar>
      </Screen>
    );
  }
  if (course.isPending) return <LoadingState label="Loading topics…" />;
  if (course.isError) return <ErrorState error={course.error} onRetry={() => void course.refetch()} />;

  const mine = (files.data?.items ?? []).filter(item => item.mine);
  const full = access.data.pending >= access.data.pending_limit;
  const creating = topic === NEW_TOPIC;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSent(null);
    if (!topic) return setError("Choose a topic.");
    if (creating && newTopic.trim().length < 2) return setError("Name the new topic.");
    if (!file) return setError("Choose a file.");
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return setError("Choose a file of 50 MB or less.");
    setError(null);
    setSending(true);
    try {
      await uploadMaterial({ offeringId: id!, file, moduleId: creating ? null : topic, newTopic: creating ? newTopic.trim() : null, notes: notes.trim() });
      setSent(file.name);
      setFile(null);
      setNotes("");
      if (creating) setTopic("");
      setNewTopic("");
      if (picker.current) picker.current.value = "";
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The upload failed. Please try again.");
    } finally {
      setSending(false);
      void access.refetch();
      void files.refetch();
    }
  }

  return (
    <form onSubmit={submit} className="screen screen-narrow" noValidate>
      <ScreenBar title="Upload material" back={back} />
      <Group title={course.data.course.code} note="An administrator checks every file before it is used." padded>
        <Field id="upload-topic" label="Topic">
          <NativeSelect value={topic} disabled={sending} onChange={event => setTopic(event.target.value)}>
            <option value="">Choose a topic</option>
            {course.data.modules.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            <option value={NEW_TOPIC}>A new topic</option>
          </NativeSelect>
        </Field>
        {creating ? (
          <Field id="upload-new-topic" label="Name of the new topic">
            <Input value={newTopic} maxLength={200} disabled={sending} onChange={event => setNewTopic(event.target.value)} />
          </Field>
        ) : null}
        <Field id="upload-file" label="File" hint="PDF, Word, PowerPoint, text or a photo, up to 50 MB.">
          <Input ref={picker} type="file" accept={UPLOAD_ACCEPT} disabled={sending} onChange={event => setFile(event.target.files?.[0] ?? null)} />
        </Field>
        <Field id="upload-notes" label="Note for the administrator" optional>
          <Textarea value={notes} maxLength={500} disabled={sending} placeholder="For example, the lecturer or week it covers" onChange={event => setNotes(event.target.value)} />
        </Field>
        <p className="text-ink-muted">Only upload files you are allowed to share, and nothing with students’ private details.</p>
        {error ? <Alert tone="error" role="alert">{error}</Alert> : null}
        {sent ? <Alert tone="success" role="status">{sent} was sent for approval.</Alert> : null}
        {full ? <Alert tone="warning">You have {access.data.pending_limit} files waiting. You can upload more once one is reviewed.</Alert> : null}
      </Group>
      <Group title="Your uploads" note={files.isSuccess && !mine.length ? "Files you send show here with their approval status." : undefined}>
        {files.isError ? <ErrorState error={files.error} onRetry={() => void files.refetch()} /> : files.isPending ? <LoadingState label="Loading your uploads…" /> : mine.map(item => (
          <Row
            key={item.id}
            lead={<IconLead icon={FileText} tone={STATUS[item.status].tone} />}
            title={item.filename}
            sub={<>{item.topic ? `${item.topic}, ` : ""}{new Date(item.submitted_at).toLocaleDateString("en-GB")}{item.reviewer_note ? <span className="mt-1 block text-ink">Reason: {item.reviewer_note}</span> : null}</>}
            trail={<StatusPill tone={STATUS[item.status].tone}>{STATUS[item.status].label}</StatusPill>}
          />
        ))}
      </Group>
      <FooterBar><Button type="submit" loading={sending} disabled={full}>Send for approval</Button></FooterBar>
    </form>
  );
}
