"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type CatalogOffering, isApiError } from "@semms/api";
import { useCatalog, useEnrollCourse, useProfile } from "@semms/api/react";
import { COPY, errorMessage, pluralize } from "@semms/core";
import { ReportDialog } from "@/components/report-dialog";
import { Button } from "@/components/ui/button";
import { CourseTile, FooterBar, Group, Screen } from "@/components/ui/list";
import { ScreenBar } from "@/components/shell/screen-bar";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { chosenElectives, electiveGroups, toggleElective } from "@/lib/course-electives";

function AcademicSummary() {
  const { data } = useProfile();
  const a = data?.academic;
  if (!a) return null;
  return (
    <dl className="mt-2 grid gap-x-4 gap-y-1 text-left text-sm sm:grid-cols-[auto_1fr]">
      {[
        ["University", a.university.name],
        ["Department", a.department.name],
        ["Level", a.level.label],
        ["Semester", `${a.semester.label}, ${a.academic_period.label}`],
      ].map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-semibold text-ink">{k}</dt>
          <dd className="text-ink-muted">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function NoCourses() {
  return (
    <EmptyState
      title={COPY.empty.noCourse}
      description={
        <>
          <p>We don&apos;t have published courses for these academic details yet:</p>
          <AcademicSummary />
          <p className="mt-3">If these details are wrong you can change them, or let us know which course you need.</p>
        </>
      }
      action={
        <>
          <Button asChild variant="outline">
            <Link href="/onboarding?change=1">Change academic details</Link>
          </Button>
          <ReportDialog targetType="technical" triggerLabel="Contact support" title="Contact support" />
          <Button asChild>
            <Link href="/home">Skip for now</Link>
          </Button>
        </>
      }
    />
  );
}

function CourseOption({
  offering,
  checked,
  disabled,
  error,
  onToggle,
}: {
  offering: CatalogOffering;
  checked: boolean;
  disabled: boolean;
  error?: unknown;
  onToggle: (checked: boolean) => void;
}) {
  const id = `course-${offering.offering_id}`;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <li>
      <label htmlFor={id} className="row check-row">
        <CourseTile code={offering.course.code} />
        <span className="row-copy">
          <span className="row-title">{offering.course.title}</span>
          <span className="row-sub">{[offering.course.code, offering.unit_count != null ? pluralize(offering.unit_count, "unit") : null, offering.lesson_count === 0 ? "coming soon" : pluralize(offering.lesson_count, "lesson")].filter(Boolean).join(", ")}</span>
          {offering.enrolled ? <span className="sr-only">Already in your courses</span> : null}
        </span>
        <input
          id={id}
          type="checkbox"
          className="check-box"
          checked={offering.enrolled || checked}
          disabled={offering.enrolled || disabled || (offering.requirement_status !== "E" && !offering.elective_group)}
          aria-describedby={errorId}
          onChange={(e) => onToggle(e.target.checked)}
        />
      </label>
      {error ? (
        <p id={errorId} role="alert" className="group-note text-danger">
          Couldn&apos;t enroll: {isApiError(error) ? errorMessage(error) : "Something went wrong. Please try again."}
        </p>
      ) : null}
    </li>
  );
}

export function CoursePicker() {
  const router = useRouter();
  const catalog = useCatalog();
  const enroll = useEnrollCourse();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [failures, setFailures] = useState<Record<string, unknown>>({});
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const needsOnboarding = catalog.data?.needs_onboarding === true;

  useEffect(() => {
    if (needsOnboarding) router.replace("/onboarding");
  }, [needsOnboarding, router]);

  if (catalog.isError) return <ErrorState error={catalog.error} onRetry={() => void catalog.refetch()} />;
  if (catalog.isPending || needsOnboarding) return <LoadingState variant="courses" label="Loading courses…" />;

  const offerings = catalog.data.offerings;
  const enrolledCount = offerings.filter((o) => o.enrolled).length;
  const running = progress !== null;
  const groups = electiveGroups(offerings);
  const choicesComplete = groups.every((g) => !g.required || chosenElectives(g.offerings, selected) >= g.count);

  const toggle = (offeringId: string, checked: boolean) => {
    setSelected((prev) => toggleElective(offerings, prev, offeringId, checked));
  };

  const enrollSelected = async () => {
    if (!choicesComplete) return;
    const ids = offerings.filter((o) => selected.has(o.offering_id) && !o.enrolled).map((o) => o.offering_id);
    const failed: Record<string, unknown> = {};
    setFailures({});
    setProgress({ done: 0, total: ids.length });
    for (const [i, offeringId] of ids.entries()) {
      try {
        await enroll.mutateAsync({ offeringId });
      } catch (err) {
        if (isApiError(err, "INVALID_PROFILE")) {
          router.replace("/onboarding");
          return;
        }
        failed[offeringId] = err;
      }
      setProgress({ done: i + 1, total: ids.length });
    }
    if (Object.keys(failed).length === 0) {
      router.push("/study");
      return;
    }
    setFailures(failed);
    setSelected(new Set(Object.keys(failed)));
    setProgress(null);
  };

  const selectable = offerings.filter((o) => !o.enrolled && (o.requirement_status === "E" || o.elective_group));
  const selectedCount = selectable.filter((o) => selected.has(o.offering_id)).length;
  const failedCount = Object.keys(failures).length;

  const status = progress
    ? `Enrolling ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
    : failedCount > 0
      ? `${pluralize(failedCount, "course")} couldn't be enrolled. Try again or skip for now.`
      : choicesComplete
        ? selectedCount > 0 ? "Save your electives to continue." : ""
        : "Choose your electives to continue.";

  if (offerings.length === 0) return <Screen narrow><ScreenBar title="Your courses" back={null} /><NoCourses /></Screen>;
  return (
    <Screen narrow>
      <ScreenBar title="Your courses" back={null} />
      <Group title={`Courses for your semester (${enrolledCount})`}>
        <ul>
          {offerings.filter((o) => !o.elective_group).map((o) => (
            <CourseOption
              key={o.offering_id}
              offering={o}
              checked={selected.has(o.offering_id)}
              disabled={running}
              error={failures[o.offering_id]}
              onToggle={(checked) => toggle(o.offering_id, checked)}
            />
          ))}
        </ul>
      </Group>
      {groups.map((group) => {
        const chosen = chosenElectives(group.offerings, selected);
        return (
          <Group key={group.name} title={`Choose ${pluralize(group.count, "elective")}`} note={group.name} action={<span role="status" className="row-value">{chosen} of {group.count}</span>}>
            <ul>
              {group.offerings.map((o) => (
                <CourseOption
                  key={o.offering_id}
                  offering={o}
                  checked={selected.has(o.offering_id)}
                  disabled={running || (!selected.has(o.offering_id) && (group.count === 1 ? group.offerings.some((other) => other.enrolled) : chosen >= group.count))}
                  error={failures[o.offering_id]}
                  onToggle={(checked) => toggle(o.offering_id, checked)}
                />
              ))}
            </ul>
          </Group>
        );
      })}
      <p role="status" aria-live="polite" className="screen-note empty:hidden">{status}</p>
      <FooterBar>
        {selectable.length > 0 && !(choicesComplete && selectedCount === 0)
          ? <Button onClick={() => void enrollSelected()} loading={running} disabled={selectedCount === 0 || !choicesComplete}>{selectedCount > 0 ? `Save ${pluralize(selectedCount, "elective")}` : "Save electives"}</Button>
          : <Button asChild><Link href="/study">Continue to Study</Link></Button>}
      </FooterBar>
    </Screen>
  );
}
