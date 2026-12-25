import { parseRpcError } from "@semms/api";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_URL } from "@/lib/env";
import { UUID_PATTERN } from "@/lib/lesson-asset-path";
import { readPhotoBody } from "@/lib/profile-photo-server";
import { putCourseMaterial } from "@/lib/r2-storage";
import { prepareStudentMaterialUpload, readStudentMaterialUpload, removeStudentMaterialUpload, verifyStudentMaterialTicket } from "@/lib/student-material-upload";
import { allowRequestWrite, getRequestSupabase } from "@/lib/supabase/request";

export const runtime = "nodejs";
export const maxDuration = 120;
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" };
const fail = (message: string, status: number) => NextResponse.json({ message }, { status, headers });

const INVALID_UPLOADS = ["INVALID_UPLOAD", "INVALID_UPLOAD_TICKET", "UPLOAD_SIZE_MISMATCH"];
/** Our own database messages are written for people; anything unexpected stays generic. */
function databaseFailure(error: unknown, fallback: string) {
  const { code, message } = parseRpcError(error);
  if (code === "FORBIDDEN") return fail(message, 403);
  if (code === "VALIDATION_FAILED") return fail(message, 422);
  if (code === "INVALID_STATE") return fail(message, 409);
  return fail(fallback, 503);
}

/**
 * Uploads from accounts an administrator assigned to this course. Access is checked before an upload
 * link is issued and again before anything is kept. File bytes go straight to private storage.
 */
export async function POST(request: NextRequest) {
  if (!allowRequestWrite(request)) return fail("Request origin is not allowed.", 403);
  if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) return fail("Use the upload form.", 415);
  try {
    const client = await getRequestSupabase(request);
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return fail("Sign in to upload course materials.", 401);
    const input = JSON.parse((await readPhotoBody(request, 16384)).toString()) as Record<string, unknown> | null;
    const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) return fail("Uploads are temporarily unavailable.", 503);

    const item = input?.action === "complete" && typeof input.ticket === "string"
      ? verifyStudentMaterialTicket(input.ticket, auth.user.id, secret) : null;
    const offeringId = item?.offeringId ?? (typeof input?.offeringId === "string" ? input.offeringId : "");
    if (!UUID_PATTERN.test(offeringId)) return fail("Choose a valid course.", 400);

    const discard = async () => { if (item) await removeStudentMaterialUpload(item.key).catch(() => undefined); };
    const access = await client.rpc("can_submit_student_material_v1", { p_offering_id: offeringId });
    if (access.error || access.data?.allowed !== true) {
      await discard();
      return databaseFailure(access.error, "Your upload access could not be checked. Please try again.");
    }

    if (input?.action === "prepare") {
      if (typeof input.filename !== "string" || typeof input.bytes !== "number") return fail("Choose a supported file up to 50 MB.", 400);
      return NextResponse.json(await prepareStudentMaterialUpload(auth.user.id, offeringId, input.filename, input.bytes, secret), { headers });
    }
    if (!item) return fail("Start the upload again.", 400);

    try {
      const notes = typeof input?.notes === "string" ? input.notes : "";
      const moduleId = typeof input?.moduleId === "string" && UUID_PATTERN.test(input.moduleId) ? input.moduleId : null;
      const newTopic = typeof input?.newTopic === "string" && input.newTopic.trim() ? input.newTopic.trim() : null;
      if (notes.length > 500) return fail("Keep the note to 500 characters or fewer.", 400);
      if (Boolean(moduleId) === Boolean(newTopic)) return fail("Choose a topic or name a new one.", 400);
      // Hash the stored file itself, never a hash or storage key supplied by the browser.
      const file = await readStudentMaterialUpload(item);
      await putCourseMaterial(file.objectKey, file.bytes, file.sha256, item.mimeType);
      const stored = { p_offering_id: offeringId, p_sha256: file.sha256, p_object_key: file.objectKey, p_mime_type: item.mimeType, p_bytes: file.bytes.length };
      const server = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });
      const receipt = await server.rpc("register_student_material_upload_v1", { ...stored, p_student_id: auth.user.id });
      if (receipt.error) return databaseFailure(receipt.error, "The file could not be registered. Please try again.");
      const submitted = await client.rpc("submit_assigned_material_v1", {
        ...stored, p_filename: item.filename, p_notes: notes, p_module_id: moduleId, p_new_topic_title: newTopic,
      });
      if (submitted.error) return databaseFailure(submitted.error, "The file could not be sent for approval. Please try again.");
      return NextResponse.json({ id: submitted.data.id, status: submitted.data.status }, { status: 201, headers });
    } finally {
      await discard();
    }
  } catch (error) {
    if (error instanceof Error && INVALID_UPLOADS.includes(error.message)) return fail("This upload is invalid or expired. Choose a supported file up to 50 MB and try again.", 400);
    if (error instanceof Error && error.message === "BODY_TOO_LARGE") return fail("The upload request is too large.", 413);
    if (error instanceof SyntaxError) return fail("Invalid upload request.", 400);
    if (error instanceof Error && error.message === "INVALID_BEARER_TOKEN") return fail("Sign in again.", 401);
    return fail("The upload failed. Please try again.", 503);
  }
}

/** Private source retrieval for enrolled submitters and authorized reviewers only. */
export async function GET(request: NextRequest) {
  const submissionId = request.nextUrl.searchParams.get("submissionId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) return fail("Choose a valid submission.", 400);
  try {
    const client = await getRequestSupabase(request);
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return fail("Sign in to view this source.", 401);
    const { data, error } = await client.rpc("get_student_material_source_v1", { p_submission_id: submissionId });
    if (error || !data?.object_key) return fail("This submission is unavailable for your account.", 403);
    const { GetObjectCommand } = await import("@aws-sdk/client-s3");
    const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
    const { getR2Storage } = await import("@/lib/r2-storage");
    const { client: storage, bucket } = getR2Storage();
    const filename = String(data.filename ?? "course-material").replace(/[\r\n]/g, "");
    const url = await getSignedUrl(storage, new GetObjectCommand({
      Bucket: bucket,
      Key: data.object_key,
      ResponseContentDisposition: "attachment; filename=\"source\"; filename*=UTF-8''" + encodeURIComponent(filename).replace(/'/g, "%27"),
      ResponseCacheControl: "private, no-store",
    }), { expiresIn: 300 });
    return new NextResponse(null, { status: 303, headers: { ...headers, Location: url } });
  } catch {
    return fail("The source is temporarily unavailable.", 503);
  }
}
