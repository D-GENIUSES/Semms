import { Check, ClipboardCheck, PenLine } from "lucide-react";
import type { CourseAssignment } from "@semms/api";
import { Group, IconLead, Row, RowValue } from "@/components/ui/list";

const isPast = (value: string) => Date.parse(value) < Date.now();
const dueText = (value: string) => new Date(value).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Work still to do first, then what is finished. */
export function AssignmentGroups({ items, offeringId }: { items: CourseAssignment[]; offeringId?: string }) {
  const row = (item: CourseAssignment) => {
    const course = item.offering_id ?? offeringId;
    const late = !item.completed && isPast(item.due_at);
    return <Row
      key={item.id}
      href={item.kind === "written" ? `/study/assignments/${item.id}` : item.kind === "lesson" ? `/study/lessons/${item.target_id}` : `/study/assessments/${item.target_id}?offering=${course}`}
      lead={<IconLead icon={item.completed ? Check : item.kind === "written" ? PenLine : ClipboardCheck} tone={item.completed ? "green" : "blue"} />}
      title={item.title}
      sub={[item.course_code, `due ${dueText(item.due_at)}`].filter(Boolean).join(", ").replace(/^due/, "Due")}
      trail={<RowValue strong={!item.completed}>{item.work?.feedback ? "Reply" : item.completed ? item.kind === "written" ? "Handed in" : "Done" : late ? "Late" : item.kind === "written" ? "Hand in" : "Open"}</RowValue>}
    />;
  };
  const todo = items.filter((item) => !item.completed);
  const done = items.filter((item) => item.completed);
  return <>
    {todo.length ? <Group title="To do">{todo.map(row)}</Group> : null}
    {done.length ? <Group title="Done">{done.map(row)}</Group> : null}
  </>;
}
