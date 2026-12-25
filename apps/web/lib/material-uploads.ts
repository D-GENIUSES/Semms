import { parseRpcError } from "@semms/api";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export type UploaderCourse = { offering_id: string; code: string; title: string; assigned: boolean };
export type UploaderCourses = { user_id: string; courses: UploaderCourse[] };
export type MaterialUploader = { user_id: string; display_name: string | null; email: string | null; courses: string[] };
export type UploadAccess = { offering_id: string; allowed: boolean; pending: number; pending_limit: number };
export type UploadTopic = { id: string; title: string; position: number };
export type OutlineSegment = { lesson_position: number; lesson_title: string };
export type SubmittedMaterial = {
  id: string;
  course_code: string;
  filename: string;
  notes: string;
  status: "pending" | "approved" | "rejected";
  topic: string | null;
  new_topic: boolean;
  submitted_at: string;
  student_name: string;
  mine: boolean;
  reviewer_note: string | null;
  job_id: string | null;
  /** Present for administrators only. */
  job_status?: string | null;
  job_error?: string | null;
  proposed_outline?: { module_title?: string; segments?: OutlineSegment[] } | null;
};

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const UPLOAD_ACCEPT = ".pdf,.docx,.pptx,.txt,.jpg,.jpeg,.png,.webp";

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await getBrowserSupabase().rpc(name, args);
  if (error) throw parseRpcError(error, status);
  return data as T;
}

export const materialUploadsApi = {
  uploader: (userId: string) => rpc<UploaderCourses>("admin_get_material_uploader_v1", { p_user_id: userId }),
  setUploader: (userId: string, offeringIds: string[], expectedIds: string[], requestKey: string) =>
    rpc<UploaderCourses>("admin_set_material_uploader_v1", {
      p_user_id: userId, p_offering_ids: offeringIds, p_expected_offering_ids: expectedIds, p_request_key: requestKey,
    }),
  uploaders: () => rpc<{ items: MaterialUploader[] }>("admin_list_material_uploaders_v1"),
  access: (offeringId: string) => rpc<UploadAccess>("get_my_material_upload_access_v1", { p_offering_id: offeringId }),
  curriculum: (offeringId: string) =>
    rpc<{ course: { code: string; title: string }; modules: UploadTopic[] }>("get_enrolled_course_curriculum_v1", { p_offering_id: offeringId }),
  submissions: (offeringId?: string) => rpc<{ items: SubmittedMaterial[] }>("list_student_materials_v1", { p_offering_id: offeringId ?? null }),
  review: (id: string, decision: "approved" | "rejected", note: string) =>
    rpc<{ id: string; status: string }>("review_student_material_v1", { p_submission_id: id, p_decision: decision, p_note: note }),
};

async function post(body: Record<string, unknown>) {
  const response = await fetch("/api/student-materials", {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const result = (await response.json().catch(() => ({}))) as { message?: string; uploadUrl?: string; ticket?: string; mimeType?: string };
  if (!response.ok) throw new Error(result.message ?? "The upload failed. Please try again.");
  return result;
}

/** Sends the file straight to private storage, then asks for approval. */
export async function uploadMaterial(input: { offeringId: string; file: File; moduleId: string | null; newTopic: string | null; notes: string }) {
  const { offeringId, file, ...details } = input;
  const upload = await post({ action: "prepare", offeringId, filename: file.name, bytes: file.size });
  const stored = await fetch(upload.uploadUrl!, { method: "PUT", headers: { "Content-Type": upload.mimeType! }, body: file });
  if (!stored.ok) throw new Error("The file could not be uploaded. Please try again.");
  await post({ action: "complete", ticket: upload.ticket, ...details });
}
