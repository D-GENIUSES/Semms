import { NextResponse } from "next/server";
import { type AnySupabaseClient, parseRpcError } from "@semms/api";

export type AiTool = "scan" | "quiz_generate" | "quiz_import" | "past_paper_import";

/**
 * Counts one use of an AI tool and gives back a reply when the person has reached today's limit. The limits are
 * in private.ai_limits. Call it after every other check, right before the paid request.
 */
export async function aiLimitReply(client: AnySupabaseClient, tool: AiTool): Promise<NextResponse | null> {
  const { error, status } = await client.rpc("claim_ai_use_v1", { p_kind: tool });
  // The site can be live shortly before the database change that adds the counter.
  if (!error || error.code === "PGRST202") return null;
  const parsed = parseRpcError(error, status);
  return NextResponse.json({ error: parsed.message }, { status: parsed.code === "RATE_LIMITED" ? 429 : 503 });
}
