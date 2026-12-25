"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSemmsApi } from "@semms/api/react";
import { Segmented } from "@/components/ui/segmented";
import { ErrorState, LoadingState } from "@/components/ui/states";

const special: Record<string, string> = {
  lesson_started: "Started a lesson", lesson_completed: "Finished a lesson", attempt_started: "Started a quiz", attempt_completed: "Finished a quiz",
  battle_queued: "Looked for a battle", battle_activated: "Played a battle", battle_completed: "Finished a battle", content_reported: "Reported a problem", signup_completed: "Signed up",
  open_home: "Home", open_study: "Study",
};
const aiNames: Record<string, string> = { scan: "Exam paper scan", quiz_generate: "Write quiz questions", quiz_import: "Read a quiz file", past_paper_import: "Read a past paper" };
function label(event: string) {
  if (special[event]) return special[event];
  const words = event.replace(/^open_(study_)?/, "").replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** What people really use, so the team can decide what to keep. Counts only. */
export function UsagePanel() {
  const api = useSemmsApi();
  const [days, setDays] = useState("7");
  const usage = useQuery({ queryKey: ["semms", "admin", "usage", days], queryFn: () => api.admin.usage(Number(days)) });
  return <section className="admin-panel admin-stack">
    <h2>What people use</h2>
    <Segmented name="usage-days" legend="Period" value={days} onChange={setDays} options={[{ value: "1", label: "Today" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />
    {usage.isPending ? <LoadingState label="Loading counts" /> : usage.isError ? <ErrorState error={usage.error} onRetry={() => void usage.refetch()} /> : <>
      <p className="text-sm text-ink-muted">{usage.data.people} {usage.data.people === 1 ? "person" : "people"} used Senns while signed in. Counts only, no names.</p>
      {usage.data.events.length ? <table className="w-full text-left">
        <thead><tr className="text-sm text-ink-muted"><th scope="col" className="py-2 font-semibold">Where or what</th><th scope="col" className="py-2 text-right font-semibold">People</th><th scope="col" className="py-2 text-right font-semibold">Times</th></tr></thead>
        <tbody className="divide-y divide-line">{usage.data.events.map((item) => <tr key={item.event}><th scope="row" className="py-2 font-normal">{label(item.event)}</th><td className="py-2 text-right tabular-nums">{item.people}</td><td className="py-2 text-right tabular-nums">{item.uses}</td></tr>)}</tbody>
      </table> : null}
      <h3 className="font-semibold">AI tools</h3>
      <table className="w-full text-left">
        <thead><tr className="text-sm text-ink-muted"><th scope="col" className="py-2 font-semibold">Tool</th><th scope="col" className="py-2 text-right font-semibold">Times</th><th scope="col" className="py-2 text-right font-semibold">Limit per person a day</th></tr></thead>
        <tbody className="divide-y divide-line">{usage.data.ai.map((item) => <tr key={item.kind}><th scope="row" className="py-2 font-normal">{aiNames[item.kind] ?? item.kind}</th><td className="py-2 text-right tabular-nums">{item.uses}</td><td className="py-2 text-right tabular-nums">{item.per_day}</td></tr>)}</tbody>
      </table>
    </>}
  </section>;
}
