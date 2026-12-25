"use client";

import { useParams } from "next/navigation";
import { FileText } from "lucide-react";
import { useMemo } from "react";
import { useCourseOverview, usePastPapers } from "@semms/api/react";
import { pastPaperCourseKey, pastPaperSession } from "@semms/core";
import { Button } from "@/components/ui/button";
import { Group, IconLead, Row, RowValue, Screen } from "@/components/ui/list";
import { EmptyState } from "@/components/ui/states";


type PastPaper = Omit<import("@semms/core").PastPaper, "questions"> & { questionCount: number };
type PaperRow = { key: string; title: string; href: string; year?: string; count: number };
const titleCollator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export default function PastQuestionsPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const overview = useCourseOverview(offeringId);
  const courseCode = overview.data?.course.code;
  const library = usePastPapers(overview.data?.offering_id ?? "");
  const coursePapers = useMemo(() => (library.data ?? []).filter(paper => pastPaperCourseKey(paper.courseCode) === pastPaperCourseKey(courseCode ?? "")), [courseCode, library.data]);
  const years = new Map<string, { start: number; rows: PaperRow[] }>();
  const undatedPast: PaperRow[] = [];
  const practiceSets: PastPaper[] = [];
  for (const paper of coursePapers) {
    const year = pastPaperSession(paper.year || paper.title);
    const row: PaperRow = { key: paper.id, title: paper.title, href: `/study/courses/${offeringId}/past-questions/${paper.id}`, year: year?.label, count: paper.questionCount };
    if (paper.kind === "past" && year) years.set(year.label, { start: year.start, rows: [...(years.get(year.label)?.rows ?? []), row] });
    else if (paper.kind === "past") undatedPast.push(row);
    else practiceSets.push(paper);
  }
  const yearGroups = [...years.entries()].sort((a, b) => b[1].start - a[1].start || titleCollator.compare(b[0], a[0])).map(([year, group]) => ({ year, rows: group.rows.sort((a, b) => titleCollator.compare(a.title, b.title)) }));
  undatedPast.sort((a, b) => titleCollator.compare(a.title, b.title));
  practiceSets.sort((a, b) => titleCollator.compare(a.title, b.title));
  const hasContent = yearGroups.length > 0 || undatedPast.length > 0 || practiceSets.length > 0;

  const pending = overview.isPending || library.isPending;
  const failed = overview.isError || library.isError;
  const total = coursePapers.length;

  return <Screen narrow>
    {overview.data ? <div className="course-head"><header className="course-band"><h2>{overview.data.course.title}</h2><p>{overview.data.course.code}{pending || failed ? "" : `, ${total} ${total === 1 ? "paper" : "papers"}`}</p></header></div> : null}
    {pending ? <Group padded><p className="text-ink-muted" role="status">Loading past questions…</p></Group> : null}
    {failed ? <Group padded><p role="status">Past questions could not be loaded.</p><Button variant="outline" onClick={() => { void overview.refetch(); void library.refetch(); }}>Try again</Button></Group> : null}
    {!pending && !failed ? <>
      {yearGroups.map((group) => <PaperGroup key={group.year} title={group.year} rows={group.rows} />)}
      {undatedPast.length ? <PaperGroup title="Past questions" rows={undatedPast} /> : null}
      {practiceSets.length ? <PaperGroup title="Practice" rows={practiceSets.map((paper) => ({ key: paper.id, title: paper.title, href: `/study/courses/${offeringId}/past-questions/${paper.id}`, count: paper.questionCount }))} /> : null}
      {hasContent ? null : <EmptyState title="No past questions published yet" description="Question sets will appear here when they are available for this course." />}
    </> : null}
  </Screen>;
}

function PaperGroup({ title, rows }: { title: string; rows: PaperRow[] }) {
  return <Group title={title}><ul>{rows.map((row) => <li key={row.key}>
    <Row href={row.href} lead={row.year ? <YearTile label={row.year} /> : <IconLead icon={FileText} tone="blue" />} title={row.title} sub={row.count ? `${row.count} ${row.count === 1 ? "question" : "questions"}` : undefined} trail={<RowValue strong>Start</RowValue>} />
  </li>)}</ul></Group>;
}

function YearTile({ label }: { label: string }) {
  const [first, second] = label.split("/");
  return <span className="course-tile" data-tone="blue" aria-hidden><span>{first}</span>{second ? <span>{second}</span> : null}</span>;
}
