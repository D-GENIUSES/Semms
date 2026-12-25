import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseRpcError } from "@semms/api";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/** The database enforces every rule of the feed. The screens only explain them. */
export const FEED_REASONS = [
  { value: "rude", label: "Rude or makes fun of someone", told: "It was rude or made fun of someone." },
  { value: "private", label: "Shares private details", told: "It shared private details." },
  { value: "advert", label: "Advert or spam", told: "It was an advert or spam." },
  { value: "name", label: "Not a real name", told: "Your name on Senns has to be your real name." },
  { value: "off_topic", label: "Not useful to students", told: "It was not useful to other students." },
] as const;
export type FeedReason = (typeof FEED_REASONS)[number]["value"];
export const FEED_POST_LIMIT = 500;

export type FeedStatus = "waiting" | "live" | "refused" | "hidden" | "removed";
export type MyFeedPost = { id: string; body: string; at: string; status: FeedStatus; reason: FeedReason | null; strike: boolean };
export type MyFeed = { open: false } | {
  open: true; is_student: boolean; posts_left: number; good_posts: number; good_posts_needed: number; strikes: number;
  last_strike_at: string | null; stopped: boolean; paused_until: string | null; can_check: boolean; is_admin: boolean;
  waiting: number | null; mine: MyFeedPost[];
};
type Written = { id: string; body: string; at: string; name: string; level: string; author_id: string; avatar_path: string | null };
export type FeedItem = Written & { mine: boolean; reported: boolean; strikes: number | null };
export type WaitingPost = Written & { department: string | null; strikes: number | null };
export type ReportedPost = Written & { strikes: number; passed_by: string | null; reports: Partial<Record<FeedReason, number>> };
export type FeedSettings = {
  is_open: boolean; faculty_ids: string[]; level_ids: string[]; revision: number;
  faculties: { id: string; name: string }[]; levels: { id: string; name: string }[]; words: string[];
  approvers: { user_id: string; name: string; active: boolean }[];
  strikes: { id: string; user_id: string; name: string; at: string; reason: FeedReason | null; body: string | null; count: number }[];
};

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await getBrowserSupabase().rpc(name, args);
  if (error) throw parseRpcError(error, status);
  return data as T;
}

export const feedApi = {
  mine: () => rpc<MyFeed>("get_my_feed_v1"),
  list: (before?: { at: string; id: string }) =>
    rpc<{ items: FeedItem[]; more: boolean }>("list_feed_v1", { p_before: before?.at ?? null, p_before_id: before?.id ?? null }),
  post: (body: string, requestKey: string) => rpc<{ id: string; status: FeedStatus }>("create_feed_post_v1", { p_body: body, p_request_key: requestKey }),
  remove: (id: string) => rpc<{ id: string }>("delete_my_feed_post_v1", { p_post_id: id }),
  report: (id: string, reason: FeedReason) => rpc<{ reported: boolean }>("report_feed_post_v1", { p_post_id: id, p_reason: reason }),
  waiting: () => rpc<{ total: number; items: WaitingPost[] }>("list_feed_waiting_v1"),
  check: (id: string, decision: "approve" | "refuse" | "pass", reason: FeedReason | null = null) =>
    rpc<{ id: string }>("check_feed_post_v1", { p_post_id: id, p_decision: decision, p_reason: reason }),
  reported: () => rpc<{ total: number; items: ReportedPost[] }>("admin_list_feed_reported_v1"),
  counts: () => rpc<{ waiting: number; reported: number }>("admin_get_feed_counts_v1"),
  decide: (id: string, keep: boolean, reason: FeedReason | null = null, strike = false) =>
    rpc<{ id: string }>("admin_decide_feed_post_v1", { p_post_id: id, p_keep: keep, p_reason: reason, p_strike: strike }),
  settings: () => rpc<FeedSettings>("admin_get_feed_settings_v1"),
  saveSettings: (value: Pick<FeedSettings, "is_open" | "faculty_ids" | "level_ids" | "words" | "revision">) =>
    rpc<FeedSettings>("admin_set_feed_settings_v1", {
      p_is_open: value.is_open, p_faculty_ids: value.faculty_ids, p_level_ids: value.level_ids, p_words: value.words, p_revision: value.revision,
    }),
  setApprover: (userId: string, allowed: boolean) => rpc<{ allowed: boolean }>("admin_set_feed_approver_v1", { p_user_id: userId, p_allowed: allowed }),
  cancelStrike: (id: string) => rpc<{ cancelled: boolean }>("admin_cancel_feed_strike_v1", { p_strike_id: id }),
};

export const feedKeys = {
  all: ["student-feed"] as const,
  mine: ["student-feed", "mine"] as const,
  list: ["student-feed", "list"] as const,
  waiting: ["student-feed", "waiting"] as const,
  reported: ["student-feed", "reported"] as const,
  settings: ["student-feed", "settings"] as const,
  counts: ["student-feed", "counts"] as const,
};

/** Whether the feed is open to this person, and what they may do in it. Use it before showing a link to /feed. */
export function useMyFeed() {
  return useQuery({ queryKey: feedKeys.mine, queryFn: feedApi.mine, staleTime: 30_000 });
}

/** Posts an administrator still has to deal with, waiting and reported together. Kept fresh while the admin area is open. */
export function useFeedToDo() {
  const counts = useQuery({ queryKey: feedKeys.counts, queryFn: feedApi.counts, refetchInterval: 60_000, retry: false });
  return counts.data ? counts.data.waiting + counts.data.reported : 0;
}

/** Any change can move a post between lists, so all of them are read again. */
export function useFeedChange<T, R>(change: (input: T) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: change, onSettled: () => client.invalidateQueries({ queryKey: feedKeys.all }) });
}
