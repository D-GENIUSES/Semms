import { oneSignalRequest, oneSignalResult } from "./onesignal.ts";
function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
}
const config = { appId: "app", apiKey: "secret-key", siteUrl: "https://senns.example" };
const payload = { id: "11111111-2222-4333-8444-555555555555", kind: "announcement", title: "Hello", body: "Body", device_key: "private-device", target: "/home" };
Deno.test("a message goes to one device and opens the checked link", () => {
  const { url, headers, body } = oneSignalRequest(config, "job-id", "sub-id", payload, 60);
  equal(url, "https://api.onesignal.com/notifications?c=push");
  equal(headers.Authorization, "Key secret-key");
  equal(body.include_subscription_ids, ["sub-id"]);
  equal(body.idempotency_key, "job-id");
  equal(body.url, "https://senns.example/notification-open/11111111-2222-4333-8444-555555555555");
  equal(body.web_push_topic.length, 32);
  equal(/private-device|secret-key/.test(JSON.stringify(body)), false);
});
Deno.test("course updates replace each other", () => {
  equal(oneSignalRequest(config, "j", "s", { ...payload, kind: "course_content" }, 60).body.web_push_topic, "course-updates");
});
Deno.test("OneSignal answers become delivery codes", () => {
  equal(oneSignalResult(200, null, { id: "m" }), { code: 200, retry: null });
  equal(oneSignalResult(200, null, { id: "", errors: ["All included players are not subscribed"] }).code, 410);
  equal(oneSignalResult(200, null, { id: "", errors: { invalid_player_ids: ["s"] } }).code, 410);
  equal(oneSignalResult(200, null, { id: "", errors: ["Something else"] }).code, 400);
  equal(oneSignalResult(200, null, null).code, 400);
  equal(oneSignalResult(429, "120", null), { code: 429, retry: 120 });
  equal(oneSignalResult(503, null, null).code, 503);
  equal(oneSignalResult(403, null, null).code, 403);
  // A missing OneSignal app must never make Senns forget a student's device.
  equal(oneSignalResult(404, null, null).code, 400);
});
