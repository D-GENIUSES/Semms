import type { HomeSummary } from "@semms/api";
import { StudentFeed } from "./student-feed";

export function HomeDashboard({ summary, owner }: { summary: HomeSummary; owner: string }) {
  return <StudentFeed owner={owner} summary={summary} />;
}

