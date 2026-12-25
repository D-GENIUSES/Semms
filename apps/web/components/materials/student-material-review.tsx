"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { parseRpcError } from "@semms/api";
import { LecturerPageHeader } from "@/components/lecturer/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/misc";
import { LoadingState } from "@/components/ui/states";
import { type MaterialUploader, materialUploadsApi, type SubmittedMaterial } from "@/lib/material-uploads";

type Notice = { tone: "success" | "error"; text: string };
const PROGRESS: Record<string, string> = {
  pending: "Waiting to be processed",
  processing: "Being turned into draft lessons",
  succeeded: "Draft lessons ready to review",
  failed: "Processing failed",
  duplicate_file: "Already processed for this course",
};

export function StudentMaterialReview() {
  const [items, setItems] = useState<SubmittedMaterial[] | null>(null);
  const [uploaders, setUploaders] = useState<MaterialUploader[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const refresh = useCallback(async () => {
    const [files, people] = await Promise.allSettled([materialUploadsApi.submissions(), materialUploadsApi.uploaders()]);
    setFailed(files.status === "rejected");
    if (files.status === "fulfilled") setItems(files.value.items);
    setUploaders(people.status === "fulfilled" ? people.value.items : null);
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  async function run(id: string, success: string, action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(id);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: "success", text: success });
      setRejecting(null);
      setReason("");
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "The change could not be saved." });
    } finally {
      await refresh();
      setBusy(null);
    }
  }

  const decide = (id: string, decision: "approved" | "rejected", note = "") => run(id,
    decision === "approved" ? "Approved. Draft lessons are being prepared; nothing is published yet." : "Rejected. The file was not processed.",
    () => materialUploadsApi.review(id, decision, note).catch(error => { throw parseRpcError(error); }));

  const confirmLessons = (item: SubmittedMaterial) => run(item.id, "Lesson split confirmed. Drafts are being written.", async () => {
    const response = await fetch("/api/material-ingestion", {
      method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: item.job_id, outline: item.proposed_outline }),
    });
    if (!response.ok) throw new Error("The lesson split could not be confirmed. Refresh and try again.");
  });

  const pending = (items ?? []).filter(item => item.status === "pending");
  const approved = (items ?? []).filter(item => item.status === "approved").slice(0, 20);

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <LecturerPageHeader title="Student submissions" description="Approve a file to turn it into draft lessons. Publishing is a separate step."
        actions={<Button variant="outline" size="sm" onClick={() => void refresh()}>Refresh</Button>} />
      {notice ? <Alert tone={notice.tone} role={notice.tone === "error" ? "alert" : "status"}>{notice.text}</Alert> : null}
      {failed ? <Alert tone="error" role="alert">The submissions could not be loaded. Refresh to try again.</Alert> : null}

      {items === null ? (failed ? null : <LoadingState label="Loading submissions…" />) : pending.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface-card">
          {pending.map(item => (
            <li key={item.id} className="space-y-2 px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold wrap-anywhere">{item.filename}</h2>
                  <p className="text-xs text-ink-muted">{item.course_code} · {item.student_name} · {new Date(item.submitted_at).toLocaleDateString("en-GB")}</p>
                  {item.topic ? <p className="text-xs text-ink-muted">{item.new_topic ? "New topic" : "Topic"}: {item.topic}</p> : null}
                </div>
                <a className="shrink-0 text-xs font-semibold text-brand-primary underline-offset-2 hover:underline" href={`/api/student-materials?submissionId=${encodeURIComponent(item.id)}`} target="_blank" rel="noopener noreferrer">Open file</a>
              </div>
              {item.notes ? <p className="text-sm">{item.notes}</p> : null}
              {rejecting === item.id ? (
                <form className="space-y-2" onSubmit={event => { event.preventDefault(); void decide(item.id, "rejected", reason.trim()); }}>
                  <Field id={`reject-${item.id}`} label="Reason, shown to the uploader" optional>
                    <Textarea value={reason} maxLength={500} onChange={event => setReason(event.target.value)} />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" variant="danger" loading={busy === item.id}>Reject file</Button>
                    <Button size="sm" variant="ghost" disabled={busy !== null} onClick={() => { setRejecting(null); setReason(""); }}>Cancel</Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" loading={busy === item.id} disabled={busy !== null || item.mine} onClick={() => void decide(item.id, "approved")}>Approve</Button>
                  <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => { setRejecting(item.id); setReason(""); }}>Reject</Button>
                  {item.mine ? <p className="self-center text-xs text-ink-muted">Another administrator must approve your own file.</p> : null}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : failed ? null : <p className="rounded-card border border-line px-3.5 py-4 text-sm text-ink-muted">No files are waiting for approval.</p>}

      {approved.length ? (
        <section className="space-y-2" aria-labelledby="approved-files">
          <h2 id="approved-files" className="text-base font-bold">Approved files</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface-card">
            {approved.map(item => {
              const lessons = item.job_status === "awaiting_outline" ? item.proposed_outline?.segments ?? [] : [];
              return (
                <li key={item.id} className="space-y-2 px-3.5 py-3">
                  <p className="text-sm font-semibold wrap-anywhere">{item.filename}</p>
                  <p className="text-xs text-ink-muted">{item.course_code} · {lessons.length ? "Check how it will be split into lessons" : PROGRESS[item.job_status ?? ""] ?? "Approved"}</p>
                  {item.job_status === "failed" && item.job_error ? <p className="text-sm text-danger wrap-anywhere">{item.job_error}</p> : null}
                  {lessons.length ? <>
                    <ol className="list-decimal space-y-1 pl-5 text-sm">{lessons.map(lesson => <li key={lesson.lesson_position}>{lesson.lesson_title}</li>)}</ol>
                    <Button size="sm" loading={busy === item.id} disabled={busy !== null} onClick={() => void confirmLessons(item)}>Create these drafts</Button>
                  </> : null}
                  {item.job_status === "succeeded" ? <Button asChild size="sm" variant="outline"><Link href="/admin/review?tab=lessons&status=draft">Review drafts</Link></Button> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="space-y-2" aria-labelledby="who-can-upload">
        <h2 id="who-can-upload" className="text-base font-bold">Who can upload</h2>
        {uploaders === null ? <p className="text-sm text-ink-muted">The list of uploaders is not available.</p> : uploaders.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface-card">
            {uploaders.map(person => (
              <li key={person.user_id} className="flex items-center justify-between gap-3 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{person.display_name || "Student"}</p>
                  <p className="text-xs text-ink-muted wrap-anywhere">{person.email}</p>
                  <p className="mt-1 flex flex-wrap gap-1">{person.courses.map(code => <Badge key={code}>{code}</Badge>)}</p>
                </div>
                <Button asChild size="sm" variant="outline"><Link href={`/admin/users?manage=${person.user_id}`}>Change</Link></Button>
              </li>
            ))}
          </ul>
        ) : <p className="rounded-card border border-line px-3.5 py-4 text-sm text-ink-muted">Nobody yet. Open a student in <Link className="font-semibold text-brand-primary underline" href="/admin/users">Users</Link> and tick their courses under Material uploads.</p>}
      </section>
    </section>
  );
}
