"use client";

import { Calculator, Plus } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import type { StudentItem } from "@semms/api";
import { useHomeSummary, useProfile, useSemmsApi } from "@semms/api/react";
import { averageNeeded, type CgpaCourse, degreeClass, type EarlierResult, GRADE_SCALES, gradeAverage, type GradeScale } from "@semms/core";
import { ScreenActions } from "@/components/shell/screen-bar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { CourseTile, Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { LoadingState } from "@/components/ui/states";
import { SAVE_STATUS, useStudentItems } from "@/lib/student-items";

type Settings = { scale: GradeScale; earlier: EarlierResult | null };
type Item = CgpaCourse | Settings;
type Saved = StudentItem<CgpaCourse>;
const SETTINGS = "settings";

export default function CgpaPage() {
  const list = useStudentItems<Item>("cgpa");
  const summary = useHomeSummary();
  const profile = useProfile();
  const api = useSemmsApi();
  const [form, setForm] = useState<{ item?: Saved } | null>(null);
  const [earlierOpen, setEarlierOpen] = useState(false);
  const [filling, setFilling] = useState(false);
  const [target, setTarget] = useState("");
  const [left, setLeft] = useState("");

  const settings = list.items.find((item) => item.id === SETTINGS)?.data as Settings | undefined;
  const scale: GradeScale = settings?.scale ?? 5;
  const earlier = settings?.earlier ?? null;
  const courses = useMemo(() => list.items.filter((item): item is Saved => item.id !== SETTINGS), [list.items]);
  const semesters = useMemo(() => {
    const groups = new Map<string, Saved[]>();
    for (const item of courses) groups.set(item.data.semester, [...(groups.get(item.data.semester) ?? []), item]);
    return [...groups].sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
      .map(([name, items]) => ({ name, items: items.sort((a, b) => a.data.code.localeCompare(b.data.code)) }));
  }, [courses]);

  if (!list.ready) return <LoadingState label="Loading your CGPA" />;

  const total = gradeAverage(courses.map((item) => item.data), scale, earlier);
  const academic = profile.data?.academic;
  const currentSemester = academic ? `${academic.level.label}, ${academic.semester.label}` : "This semester";
  const enrolled = summary.data?.enrolled_courses ?? [];
  const missing = enrolled.filter((course) => !courses.some((item) => item.data.code === course.code));
  const saveSettings = (next: Partial<Settings>) => list.save(SETTINGS, { scale, earlier, ...next });
  const targetValue = Number(target);
  const needed = target && left ? averageNeeded(total, targetValue, Number(left)) : null;

  async function addCurrent() {
    setFilling(true);
    // The course page knows the units. A course that cannot be read starts at 3 and can be changed.
    const units = await Promise.all(missing.map((course) => api.getCourseOverview(course.offering_id).then((data) => data.unit_count ?? 3, () => 3)));
    list.saveMany(missing.map((course, index) => ({ id: crypto.randomUUID(), data: { semester: currentSemester, code: course.code, units: units[index] || 3, grade: "" } })));
    setFilling(false);
  }

  function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name)).trim();
    list.save(form?.item?.id ?? crypto.randomUUID(), { semester: text("semester"), code: text("code").toUpperCase(), units: Number(text("units")), grade: text("grade") });
    setForm(null);
  }

  return <Screen narrow>
    <ScreenActions><button type="button" className="notification-button" aria-label="Add a course" onClick={() => setForm({})}><Plus size={24} strokeWidth={1.9} aria-hidden /></button></ScreenActions>
    <Group>
      <div className="score-head">
        <p className="cgpa-value" role="status" aria-label={total.average === null ? "No CGPA yet" : `CGPA ${total.average.toFixed(2)} out of ${scale}`}><strong>{total.average === null ? "–" : total.average.toFixed(2)}</strong><span>of {scale}.00</span></p>
        <p className="text-ink-muted">{total.average === null ? "Add your courses and grades to see your CGPA." : [degreeClass(total.average, scale), `${total.units} units`].filter(Boolean).join(", ")}</p>
      </div>
      <Row title="Grading scale" trail={<span className="cgpa-scale" role="group" aria-label="Grading scale">{([5, 4] as const).map((value) => <button key={value} type="button" aria-pressed={scale === value} onClick={() => saveSettings({ scale: value })}>{value} points</button>)}</span>} />
      <Row onClick={() => setEarlierOpen(true)} title="Results before Senns" sub={earlier ? `${earlier.cgpa.toFixed(2)} over ${earlier.units} units` : "Add the CGPA you already have"} />
    </Group>

    {missing.length ? <Group>
      <Row onClick={() => void addCurrent()} disabled={filling} lead={<IconLead icon={Calculator} tone="pink" />} title={filling ? "Adding…" : "Add this semester's courses"} sub={missing.map((course) => course.code).join(", ")} />
    </Group> : null}

    {semesters.map(({ name, items }) => {
      const result = gradeAverage(items.map((item) => item.data), scale);
      return <Group key={name} title={name} action={result.average === null ? undefined : <RowValue strong>GPA {result.average.toFixed(2)}</RowValue>}>
        {items.map((item) => <Row key={item.id} onClick={() => setForm({ item })} label={`Change ${item.data.code}, ${item.data.units} units, ${item.data.grade || "no grade yet"}`} lead={<CourseTile code={item.data.code} />} title={item.data.code} sub={`${item.data.units} ${item.data.units === 1 ? "unit" : "units"}`} trail={<RowValue strong>{item.data.grade || "Add grade"}</RowValue>} />)}
      </Group>;
    })}

    {total.average !== null ? <Group title="What do I need?" padded>
      <div className="grid grid-cols-2 gap-3">
        <Field id="cgpa-target" label="CGPA I want"><Input type="number" inputMode="decimal" min={0} max={scale} step="0.01" value={target} onChange={(event) => setTarget(event.target.value)} placeholder={scale === 5 ? "4.50" : "3.50"} /></Field>
        <Field id="cgpa-left" label="Units left"><Input type="number" inputMode="numeric" min={1} max={400} value={left} onChange={(event) => setLeft(event.target.value)} placeholder="60" /></Field>
      </div>
      {needed !== null ? <p role="status">{targetValue > scale || needed > scale
        ? `${target} is out of reach in ${left} units, even with every grade an A.`
        : needed === 0 ? `You are safe. Any passing result keeps you at ${target}.` : <>You need an average of <strong>{needed.toFixed(2)}</strong> over your next {left} units.</>}</p> : null}
    </Group> : null}
    <p className="screen-note">{SAVE_STATUS[list.status]}. This is your own record. Your school&apos;s result is the official one.</p>

    <Dialog open={form !== null} onOpenChange={(open) => { if (!open) setForm(null); }}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{form?.item ? form.item.data.code : "Add a course"}</DialogTitle>
        <form key={form?.item?.id ?? "new"} className="grid gap-4" onSubmit={saveCourse}>
          <Field id="cgpa-code" label="Course code"><Input required name="code" maxLength={20} autoComplete="off" defaultValue={form?.item?.data.code} placeholder="GST 112" /></Field>
          <Field id="cgpa-semester" label="Semester"><Input required name="semester" maxLength={60} list="cgpa-semesters" defaultValue={form?.item?.data.semester ?? currentSemester} /></Field>
          <datalist id="cgpa-semesters">{semesters.map(({ name }) => <option key={name} value={name} />)}</datalist>
          <div className="grid grid-cols-2 gap-3">
            <Field id="cgpa-units" label="Units"><Input required name="units" type="number" inputMode="numeric" min={1} max={30} defaultValue={form?.item?.data.units ?? 3} /></Field>
            <Field id="cgpa-grade" label="Grade"><NativeSelect name="grade" defaultValue={form?.item?.data.grade ?? ""}><option value="">Not out yet</option>{Object.keys(GRADE_SCALES[scale]).map((grade) => <option key={grade}>{grade}</option>)}</NativeSelect></Field>
          </div>
          <Button type="submit" block>Save</Button>
          {form?.item ? <Button variant="danger-outline" block onClick={() => { list.remove(form.item!.id); setForm(null); }}>Remove course</Button> : null}
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={earlierOpen} onOpenChange={setEarlierOpen}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Results before Senns</DialogTitle>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          saveSettings({ earlier: { cgpa: Number(data.get("cgpa")), units: Number(data.get("units")) } });
          setEarlierOpen(false);
        }}>
          <Field id="earlier-cgpa" label="CGPA so far"><Input required name="cgpa" type="number" inputMode="decimal" min={0} max={scale} step="0.01" defaultValue={earlier?.cgpa} /></Field>
          <Field id="earlier-units" label="Units so far"><Input required name="units" type="number" inputMode="numeric" min={1} max={400} defaultValue={earlier?.units} /></Field>
          <Button type="submit" block>Save</Button>
          {earlier ? <Button variant="danger-outline" block onClick={() => { saveSettings({ earlier: null }); setEarlierOpen(false); }}>Remove</Button> : null}
        </form>
      </DialogContent>
    </Dialog>
  </Screen>;
}
