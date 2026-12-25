"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Clock3, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { HomeSummary, StudentItem } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Group, IconLead, Row, RowValue } from "@/components/ui/list";
import { useStudentItems } from "@/lib/student-items";
import { oldPlanner, type PlannerEntry as Entry } from "@/lib/student-items-old";

type Kind = "Task" | "Countdown";
type Saved = StudentItem<Entry>;

function localDate() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

function daysUntil(date: string, today: string) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

function when(entry: Entry, today: string) {
  const days = daysUntil(entry.date, today);
  const label = new Date(`${entry.date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  if (!Number.isFinite(days)) return entry.date;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return days > 1 ? `${label}, ${days} days left` : label;
}

/** Today's classes from the timetable, with the student's own tasks and countdowns. */
export function TodayPanel({ summary, owner }: { summary?: HomeSummary; owner?: string }) {
  const api = useSemmsApi();
  const classes = useQuery({ queryKey: ["home-timetable", owner], queryFn: () => api.getTimetable(), enabled: Boolean(summary && owner && owner !== "design-preview"), staleTime: 60_000 });
  const planner = useStudentItems<Entry>("planner", "", oldPlanner(owner), Boolean(owner));
  const [showAll, setShowAll] = useState(false);
  const [form, setForm] = useState<{ kind: Kind; item?: Saved } | null>(null);
  const today = localDate();
  const slots = (classes.data?.slots ?? []).filter((slot) => slot.day === new Date().getDay()).sort((a, b) => a.start.localeCompare(b.start));
  const entries = [...planner.items].sort((a, b) => a.data.date.localeCompare(b.data.date));
  // An unfinished task stays in view after its date. A countdown is over once the day has passed.
  const upcoming = entries.filter(({ data }) => !data.done && (data.kind === "Task" || data.date >= today));
  const past = entries.filter(({ data }) => data.done || (data.kind === "Countdown" && data.date < today)).reverse().slice(0, 30);
  const courseCode = (id: string) => summary?.enrolled_courses.find((course) => course.offering_id === id)?.code ?? "Class";
  const editing = form?.item;
  const hasTimetable = Boolean(classes.data?.slots?.length);
  const visible = showAll ? upcoming : upcoming.slice(0, 3);

  const open = (kind: Kind, item?: Saved) => { setForm({ kind, item }); };
  const tick = ({ id, data }: Saved) => planner.save(id, { ...data, done: !data.done });

  return <div>
    <Group id="plan-your-day" title="Plan your day" action={<span className="plan-date">{new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>}>
      {slots.map((slot) => <Row key={slot.id} href="/timetable" lead={<span className="row-time">{slot.start}</span>} title={`${courseCode(slot.courseId)} class`} sub={slot.notes ? `Ends ${slot.end}, ${slot.notes}` : `Ends ${slot.end}`} trail={null} />)}
      {visible.map((item) => {
        const { title, kind, date } = item.data;
        const late = date < today;
        return <div key={item.id} className="planner-row">
          {kind === "Task"
            ? <button type="button" className="tick-button" aria-label={`Mark “${title}” as done`} onClick={() => tick(item)}><Check size={16} strokeWidth={2.6} aria-hidden /></button>
            : <IconLead icon={Clock3} tone="amber" />}
          <Row onClick={() => open(kind, item)} label={`Change ${title}, ${when(item.data, today)}`} title={title} trail={<RowValue strong={late}>{late ? "Overdue" : when(item.data, today)}</RowValue>} />
        </div>;
      })}
      {upcoming.length > visible.length ? <button type="button" className="text-action today-more" onClick={() => setShowAll(true)}>Show all {upcoming.length}</button> : null}
      <div className="plan-foot">
        {!slots.length && !upcoming.length && !classes.isLoading ? <p>{hasTimetable ? "No classes today." : "Nothing planned yet."}</p> : null}
        <div>
          <Button asChild size="sm" variant="outline"><Link href="/timetable">{hasTimetable ? null : <Plus aria-hidden />}Timetable</Link></Button>
          <Button size="sm" variant="outline" onClick={() => open("Task")}><Plus aria-hidden />Task</Button>
          <Button size="sm" variant="outline" onClick={() => open("Countdown")}><Plus aria-hidden />Countdown</Button>
        </div>
      </div>
      {past.length ? <details className="past-entries"><summary>Done and earlier</summary>{past.map((item) => <div key={item.id} className="planner-row" data-done={item.data.done || undefined}>
        {item.data.kind === "Task" ? <button type="button" className="tick-button" aria-pressed={Boolean(item.data.done)} aria-label={`Mark “${item.data.title}” as not done`} onClick={() => tick(item)}><Check size={16} strokeWidth={2.6} aria-hidden /></button> : null}
        <button type="button" className="planner-old" onClick={() => open(item.data.kind, item)}>{item.data.title}, {when(item.data, today)}</button>
      </div>)}</details> : null}
    </Group>
    <Dialog open={form !== null} onOpenChange={(value) => { if (!value) setForm(null); }}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{editing ? `Change this ${form?.kind.toLowerCase()}` : form?.kind === "Countdown" ? "Add a countdown" : "Add a task"}</DialogTitle>
        <form key={editing?.id ?? form?.kind} className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          if (!form) return;
          const data = new FormData(event.currentTarget);
          const title = String(data.get("title")).trim();
          if (!title) return;
          planner.save(editing?.id ?? crypto.randomUUID(), { ...editing?.data, title, date: String(data.get("date")), kind: form.kind });
          setForm(null);
        }}>
          <Field id="planner-title" label={form?.kind === "Countdown" ? "What is it for?" : "What do you need to do?"}><Input required name="title" maxLength={120} defaultValue={editing?.data.title} /></Field>
          <Field id="planner-date" label="Date"><Input required name="date" type="date" defaultValue={editing?.data.date ?? today} /></Field>
          <Button type="submit" block>Save</Button>
          {editing ? <Button variant="danger-outline" block onClick={() => { planner.remove(editing.id); setForm(null); }}>Delete</Button> : null}
        </form>
      </DialogContent>
    </Dialog>
    {classes.isError ? <p className="group-note" role="status">Today&apos;s classes could not load. <Link className="text-brand-primary underline" href="/timetable">Open timetable</Link></p> : null}
  </div>;
}
