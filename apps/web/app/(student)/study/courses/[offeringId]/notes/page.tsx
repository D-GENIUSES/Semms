"use client";

import { NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { use, useMemo, useState } from "react";
import { ScreenActions, ScreenBar } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FooterBar, Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { SAVE_STATUS, useStudentItems } from "@/lib/student-items";
import { type NoteData, oldNotes } from "@/lib/student-items-old";

type Note = { id: string; title: string; body: string; updated: number };

function dateLabel(time: number) {
  if (!time) return "";
  const date = new Date(time);
  return date.toDateString() === new Date().toDateString() ? "Today" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function CourseNotesPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = use(params);
  return <Notes key={offeringId} offeringId={offeringId} />;
}

function Notes({ offeringId }: { offeringId: string }) {
  const list = useStudentItems<NoteData>("note", offeringId, oldNotes(offeringId));
  const notes = useMemo(() => list.items.map(({ id, data }): Note => ({ id, title: data.title, body: data.body, updated: data.written })), [list.items]);
  const [open, setOpen] = useState<Note | null>(null);
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState(false);
  const saved = open ? notes.find((note) => note.id === open.id) : undefined;
  const changed = Boolean(open && (open.title !== (saved?.title ?? "") || open.body !== (saved?.body ?? "")));
  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    return [...notes].filter((note) => !words || `${note.title} ${note.body}`.toLowerCase().includes(words)).sort((a, b) => b.updated - a.updated);
  }, [notes, query]);

  function save() {
    if (!open || (!open.title.trim() && !open.body.trim())) return;
    const note = { ...open, title: open.title.trim() || open.body.trim().split("\n")[0]?.slice(0, 60) || "Untitled note", updated: Date.now() };
    list.save(note.id, { title: note.title, body: note.body, written: note.updated });
    setOpen(note);
  }

  function create() { setOpen({ id: crypto.randomUUID(), title: "", body: "", updated: 0 }); }

  if (open) return <Screen narrow className="note-screen">
    <ScreenBar title={saved ? "Edit note" : "New note"} />
    <ScreenActions><button type="button" onClick={save} disabled={!changed}>Save</button></ScreenActions>
    <Group className="note-editor">
      <input aria-label="Note title" placeholder="Title" maxLength={120} value={open.title} onChange={(event) => { setOpen({ ...open, title: event.target.value }); }} />
      <p role="status">{changed ? "Not saved yet" : saved ? SAVE_STATUS[list.status] : "Saves to your account"}</p>
      <textarea aria-label="Note" placeholder="Start writing" maxLength={50_000} value={open.body} onChange={(event) => { setOpen({ ...open, body: event.target.value }); }} />
    </Group>
    <FooterBar>
      {saved ? <Button variant="outline" onClick={() => setRemoving(true)}><Trash2 aria-hidden /> Delete</Button> : null}
      <Button onClick={() => { save(); setOpen(null); }}>Done</Button>
    </FooterBar>
    <ConfirmDialog open={removing} onOpenChange={setRemoving} title="Delete this note?" description="It is removed from your account on every device and cannot be brought back." confirmLabel="Delete note" destructive onConfirm={() => { list.remove(open.id); setRemoving(false); setOpen(null); }} />
  </Screen>;

  if (!list.ready) return <LoadingState label="Loading your notes" />;
  return <Screen narrow>
    <ScreenActions><button type="button" className="notification-button" aria-label="New note" onClick={create}><Plus size={24} strokeWidth={1.9} aria-hidden /></button></ScreenActions>
    {notes.length ? <Group>
      <label className="search-line"><Search size={20} aria-hidden /><Input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {found.map((note) => <Row key={note.id} onClick={() => { setOpen(note); }} lead={<IconLead icon={NotebookPen} tone="blue" />} title={note.title} sub={note.body.trim().slice(0, 80) || undefined} trail={<RowValue>{dateLabel(note.updated)}</RowValue>} />)}
      {found.length ? null : <p className="group-note pt-4">No note matches that.</p>}
    </Group> : <EmptyState title="No notes yet" description="Write what you want to remember. They open on any phone or laptop you sign in on." />}
    <FooterBar><Button onClick={create}><Plus aria-hidden /> New note</Button></FooterBar>
  </Screen>;
}
