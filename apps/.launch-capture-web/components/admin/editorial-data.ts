"use client";
import { useQuery } from "@tanstack/react-query";
import { useSemmsApi } from "@semms/api/react";
import type { EditorialFilters, EditorialType } from "@semms/api";
export const editorialKey = ["semms", "admin", "editorial"] as const;
export function useEditorialContext() {
  const api = useSemmsApi();
  return useQuery({
    queryKey: [...editorialKey, "context"],
    queryFn: () => api.admin.editorialContext(),
  });
}
export function useEditorialList(filters: EditorialFilters) {
  const api = useSemmsApi();
  return useQuery({
    queryKey: [...editorialKey, "list", filters],
    queryFn: () => api.admin.editorialList(filters),
  });
}
export function useEditorialItem(type: EditorialType, id: string) {
  const api = useSemmsApi();
  return useQuery({
    queryKey: [...editorialKey, "item", type, id],
    queryFn: () => api.admin.editorialItem(type, id),
    enabled: !!id,
  });
}
export const typeLabels: Record<EditorialType, string> = {
  lesson_version: "Lessons",
  question_version: "Questions",
  assessment_version: "Assessments",
};
export const reviewLabels: Record<string, string> = {
  not_reviewed: "Not reviewed",
  changes_requested: "Changes requested",
  approved: "Approved",
};
export function readEditorialFilters(
  params: URLSearchParams,
): EditorialFilters {
  const legacy: Record<string, EditorialType> = {
    lessons: "lesson_version",
    questions: "question_version",
    assessments: "assessment_version",
  };
  const type = params.get("type") ?? legacy[params.get("tab") ?? ""] ?? "";
  return {
    q: params.get("q") ?? "",
    course: params.get("course") ?? "",
    type: type in typeLabels ? (type as EditorialType) : "",
    status: params.get("status") ?? "draft",
    review: params.get("review") ?? "",
    assignee: params.get("assignee") ?? "",
    page: Math.max(0, Number(params.get("page")) || 0),
    limit: 25,
  };
}
export function filterUrl(filters: EditorialFilters) {
  const p = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== "" && v !== undefined && k !== "limit") p.set(k, String(v));
  });
  return "/admin/review?" + p.toString();
}
