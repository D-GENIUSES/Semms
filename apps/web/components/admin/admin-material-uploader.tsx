"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { newRequestKey, parseRpcError } from "@semms/api";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ManagedUser } from "@/lib/admin-users-api";
import { materialUploadsApi, type UploaderCourse } from "@/lib/material-uploads";

const assignedIds = (courses: UploaderCourse[]) => courses.filter(course => course.assigned).map(course => course.offering_id);

/** Lets one account upload materials for courses it is taking. Not a role. */
export function AdminMaterialUploader({ user, disabled, onBusyChange }: { user: ManagedUser; disabled: boolean; onBusyChange: (busy: boolean) => void }) {
  const [courses, setCourses] = useState<UploaderCourse[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestKey = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    materialUploadsApi.uploader(user.id).then(
      data => { if (active) { setCourses(data.courses); setSelected(assignedIds(data.courses)); } },
      () => { if (active) setMessage({ tone: "error", text: "Upload access could not be loaded." }); },
    );
    return () => { active = false; };
  }, [user.id, attempt]);

  function reload() {
    setMessage(null);
    setCourses(null);
    setAttempt(value => value + 1);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courses || saving) return;
    setSaving(true);
    onBusyChange(true);
    setMessage(null);
    requestKey.current ??= newRequestKey();
    try {
      const data = await materialUploadsApi.setUploader(user.id, selected, assignedIds(courses), requestKey.current);
      const next = assignedIds(data.courses);
      setCourses(data.courses);
      setSelected(next);
      requestKey.current = null;
      setMessage({ tone: "success", text: next.length ? "Upload access saved." : "Upload access removed." });
    } catch (error) {
      const problem = parseRpcError(error);
      setMessage({ tone: "error", text: problem.code === "STALE_REVISION" ? "Upload access changed elsewhere. Reload and try again." : problem.message });
    } finally {
      setSaving(false);
      onBusyChange(false);
    }
  }

  const frozen = Boolean(user.deactivated_at);
  return (
    <form className="mt-2 flex flex-col gap-3 border-t border-line pt-4" onSubmit={event => void save(event)}>
      <h3 className="font-bold">Material uploads</h3>
      <p className="text-sm text-ink-muted">Tick the courses this account may upload materials for. Every file still needs your approval.</p>
      {message ? <Alert tone={message.tone} role={message.tone === "error" ? "alert" : "status"}
        action={message.tone === "error" ? <Button size="sm" variant="outline" onClick={reload}>Reload</Button> : undefined}>{message.text}</Alert> : null}
      {courses === null ? (message ? null : <p role="status" className="text-sm text-ink-muted">Loading courses…</p>) : courses.length ? (
        <fieldset disabled={disabled || saving || frozen} className="flex min-w-0 flex-col gap-3">
          <legend className="sr-only">Courses this account may upload materials for</legend>
          <div className="max-h-64 overflow-y-auto rounded-control border border-line">
            {courses.map(course => (
              <label key={course.offering_id} className="flex items-start gap-3 border-t border-line px-3 py-3 text-sm first:border-t-0">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={selected.includes(course.offering_id)}
                  onChange={event => {
                    requestKey.current = null;
                    setMessage(null);
                    setSelected(ids => event.target.checked ? [...ids, course.offering_id] : ids.filter(id => id !== course.offering_id));
                  }} />
                <span><strong>{course.code}</strong> · {course.title}</span>
              </label>
            ))}
          </div>
          <Button type="submit" loading={saving}>Save upload access</Button>
        </fieldset>
      ) : <p className="text-sm text-ink-muted">This account is not taking any courses yet.</p>}
      {frozen ? <Alert tone="warning">Reactivate this account before changing its upload access.</Alert> : null}
    </form>
  );
}
