"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { newRequestKey, type EditorialDetail } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { lessonSectionId, type CourseNoteReference, type LessonBlock } from "@semms/core";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { editorialKey, useEditorialItem, useEditorialList } from "./editorial-data";
import { MutationError } from "./shared";

/** Same names students see on the link: the block's title, a heading's text, or its place in the note. */
function noteSections(blocks: LessonBlock[] = []) {
  return blocks.flatMap((block, index) => {
    if (block.type === "checkpoint") return [];
    const title = "title" in block && block.title ? block.title : block.type === "heading" ? block.text : "";
    const opening = "text" in block && typeof block.text === "string" ? block.text : "";
    return [{ id: lessonSectionId(block, index), label: title || `Section ${index + 1}${opening ? `: ${opening.slice(0, 70)}` : ""}`, heading: block.type === "heading" }];
  });
}

/** Links a question to the exact part of a published note that teaches it. */
export function NoteLinkPicker({ courseId, references, onChange }: {
  courseId: string;
  references: CourseNoteReference[];
  onChange: (references: CourseNoteReference[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [lesson, setLesson] = useState("");
  const [section, setSection] = useState("");
  const lessons = useEditorialList({ course: courseId, type: "lesson_version", status: "published", q: search, limit: 50 });
  const note = useEditorialItem("lesson_version", lesson);
  const chosen = lessons.data?.items.find(item => item.id === lesson);
  const sections = noteSections(note.data?.document.blocks);
  const headings = sections.filter(item => item.heading);
  const added = references.some(item => item.lesson_version_id === lesson && item.section_id === section);
  return <fieldset className="admin-stack">
    <legend className="font-semibold">Links to course notes</legend>
    <p className="text-xs text-ink-muted">Students see these under the explanation. Link only the part that teaches this question.</p>
    {references.map(reference => <NoteLink key={`${reference.lesson_version_id}:${reference.section_id}`} reference={reference} onRemove={() => onChange(references.filter(item => item !== reference))} />)}
    {search || (lessons.data?.total ?? 0) > 50 ? <label>
      Find a note
      <Input type="search" value={search} onChange={event => { setSearch(event.target.value); setLesson(""); setSection(""); }} />
    </label> : null}
    <label>
      Note
      <NativeSelect value={lesson} onChange={event => { setLesson(event.target.value); setSection(""); }}>
        <option value="">{lessons.isPending ? "Loading notes…" : lessons.data?.items.length ? "Choose a note" : search ? "No note matches" : "No published notes in this course"}</option>
        {lessons.data?.items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </NativeSelect>
    </label>
    {lesson ? <label>
      Part of the note
      <NativeSelect value={section} onChange={event => setSection(event.target.value)}>
        <option value="">{note.isPending ? "Loading…" : "Choose a part"}</option>
        {headings.length ? <optgroup label="Headings">{headings.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup> : null}
        <optgroup label="Other parts">{sections.filter(item => !item.heading).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>
      </NativeSelect>
    </label> : null}
    <MutationError error={lessons.error ?? note.error} />
    <Button type="button" variant="outline" disabled={!chosen || !section || added || references.length >= 20} onClick={() => {
      onChange([...references, { lesson_id: chosen!.logical_id, lesson_version_id: lesson, section_id: section }]);
      setSection("");
    }}>{added ? "Already linked" : "Add link"}</Button>
  </fieldset>;
}

function NoteLink({ reference, onRemove }: { reference: CourseNoteReference; onRemove: () => void }) {
  const note = useEditorialItem("lesson_version", reference.lesson_version_id);
  const section = noteSections(note.data?.document.blocks).find(item => item.id === reference.section_id);
  const broken = note.isError || (note.data && (note.data.item.status !== "published" || !section));
  return <div className="flex items-center justify-between gap-2 text-sm">
    <span>
      {note.data ? `${note.data.item.title}, ${section?.label ?? "missing part"}` : note.isError ? "This note could not be loaded" : "Loading…"}
      {broken && !note.isError ? <span className="block text-xs text-warning">Students can&apos;t see this link because the note has changed. Remove it and link the current version.</span> : null}
    </span>
    <Button type="button" variant="ghost" onClick={onRemove}>Remove</Button>
  </div>;
}

/** Reasons and note links can be added to a published question because they never change its answer. */
export function PublishedTeachingEditor({ detail }: { detail: EditorialDetail }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const options = detail.document.options ?? [];
  const [reasons, setReasons] = useState<Record<string, string>>(() => Object.fromEntries(options.map(option => [option.id, option.explanation ?? ""])));
  const [references, setReferences] = useState(detail.document.note_references ?? []);
  const [requestKey, setRequestKey] = useState(newRequestKey);
  const save = useMutation({
    mutationFn: () => api.admin.savePracticeCorrection({
      versionId: detail.item.id,
      options: options.map(option => ({ id: option.id, body: option.body, explanation: reasons[option.id]!.trim() })),
      references,
      requestKey,
    }),
    onSuccess: () => { setRequestKey(newRequestKey()); void qc.invalidateQueries({ queryKey: [...editorialKey, "item", "question_version", detail.item.id] }); },
  });
  const edited = () => { if (!save.isIdle) save.reset(); setRequestKey(newRequestKey()); };
  const missing = options.filter(option => !reasons[option.id]?.trim()).length;
  return <details>
    <summary>Explanations and note links</summary>
    <form className="admin-stack mt-3" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
      <fieldset disabled={save.isPending} className="admin-stack">
        {options.map(option => <label key={option.id}>
          Why {option.label} is {option.id === detail.document.answer?.correct_option_id ? "right" : "wrong"}
          <Textarea maxLength={4000} value={reasons[option.id] ?? ""} onChange={event => { edited(); setReasons(previous => ({ ...previous, [option.id]: event.target.value })); }} />
        </label>)}
        <NoteLinkPicker courseId={detail.item.course_id} references={references} onChange={value => { edited(); setReferences(value); }} />
        <MutationError error={save.error} />
        {missing ? <p className="text-xs text-ink-muted">Every option needs its reason before this can be saved. {missing} still empty.</p> : null}
        {save.isSuccess ? <p role="status" className="text-sm text-success">Saved. Students see this straight away.</p> : null}
        <Button type="submit" loading={save.isPending} disabled={missing > 0}>Save explanations</Button>
      </fieldset>
    </form>
  </details>;
}
