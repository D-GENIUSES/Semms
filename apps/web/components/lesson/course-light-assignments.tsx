"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "@semms/api";
import { useSemmsApi } from "@semms/api/react";
import { Group } from "@/components/ui/list";
import { EmptyState, InlineError } from "@/components/ui/states";
import { AssignmentGroups } from "./assignment-rows";

export function CourseLightAssignments({ offeringId, showEmptyState = false }: { offeringId: string; showEmptyState?: boolean }) {
  const api = useSemmsApi();
  const list = useQuery({ queryKey: qk.assignments(offeringId), queryFn: () => api.listAssignments(offeringId), staleTime: 30_000 });
  if (list.isError) return <Group padded><InlineError error={list.error} /></Group>;
  const items = list.data?.items ?? [];
  if (!items.length) return showEmptyState && list.data ? <EmptyState title="No assignments yet" description="Work your lecturer sets for this course will appear here." /> : null;
  return <AssignmentGroups items={items} offeringId={offeringId} />;
}
