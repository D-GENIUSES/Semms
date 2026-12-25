import { retryAfterSeconds } from "./policy.ts";

export type OneSignalConfig = { appId: string; apiKey: string; siteUrl: string };
export type PushPayload = { id: string; kind?: string; title?: string; body?: string };

/** One message to one device. Only the notification text and its link leave Senns: no name, email or account ID. */
export function oneSignalRequest(config: OneSignalConfig, jobId: string, subscriptionId: string, payload: PushPayload, ttl: number) {
  const link = (path: string) => new URL(path, config.siteUrl).href;
  return {
    url: "https://api.onesignal.com/notifications?c=push",
    headers: { "Content-Type": "application/json", Authorization: `Key ${config.apiKey}` },
    body: {
      app_id: config.appId,
      target_channel: "push",
      include_subscription_ids: [subscriptionId],
      // A retried job keeps its key, so OneSignal never shows it twice.
      idempotency_key: jobId,
      headings: { en: String(payload.title || "Senns").slice(0, 100) },
      contents: { en: String(payload.body || "You have an update in Senns.").slice(0, 500) },
      // The page behind this link checks who is signed in before it opens anything.
      url: link(`/notification-open/${encodeURIComponent(payload.id)}`),
      chrome_web_icon: link("/icons/notification-blue-192.png"),
      firefox_icon: link("/icons/notification-blue-192.png"),
      chrome_web_badge: link("/icons/notification-badge.png"),
      web_push_topic: payload.kind === "course_content" ? "course-updates" : payload.id.replaceAll("-", ""),
      ttl,
    },
  };
}

/**
 * Turns OneSignal's answer into the codes finish_push_job_v1 understands: 2xx sent, 410 forget this
 * device, 0/429/5xx try again, anything else failed. OneSignal answers 200 even when nobody was reached.
 */
export function oneSignalResult(status: number, retryAfter: string | null, body: unknown): { code: number; retry: number | null } {
  const retry = retryAfterSeconds(retryAfter);
  // 404 and 410 here would be about the OneSignal app, not the student's device.
  if (status < 200 || status > 299) return { code: status === 404 || status === 410 ? 400 : status, retry };
  const { id, errors } = (body && typeof body === "object" ? body : {}) as { id?: unknown; errors?: unknown };
  if (typeof id === "string" && id) return { code: 200, retry: null };
  const unsubscribed = Array.isArray(errors)
    ? errors.some((error) => /not subscribed/i.test(String(error)))
    : Boolean(errors && typeof errors === "object" && "invalid_player_ids" in errors);
  return { code: unsubscribed ? 410 : 400, retry: null };
}
