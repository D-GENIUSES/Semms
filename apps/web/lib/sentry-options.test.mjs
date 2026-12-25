import assert from "node:assert/strict";
import test from "node:test";
import { cleanEvent, cleanText } from "./sentry-options.ts";

test("text loses emails, tokens, phone numbers and address details", () => {
  assert.equal(cleanText("No row for ada.obi+1@uni.edu.ng"), "No row for [email]");
  assert.equal(cleanText("GET https://x.supabase.co/rest/v1/profiles?email=eq.ada%40uni.edu failed"), "GET https://x.supabase.co/rest/v1/profiles failed");
  assert.equal(cleanText("jwt eyJhbGciOi.eyJzdWIi.sig-1 bad"), "jwt [token] bad");
  assert.equal(cleanText("call +234 803 123 4567 now"), "call [number] now");
});
test("text that explains the fault is kept", () => {
  for (const text of ["Cannot read properties of undefined (reading 'title')", "Question 11111111-2222-4333-8444-555555555555 missing", "Expected 20 got 4500"]) assert.equal(cleanText(text), text);
});
test("an event keeps the fault and drops the person", () => {
  const event = cleanEvent({
    type: undefined, user: { id: "u1", email: "ada@uni.edu", ip_address: "1.2.3.4" }, extra: { answers: ["B"] }, server_name: "host",
    request: { method: "POST", url: "https://scholau.com/verify?code=123", headers: { cookie: "sb=1" }, cookies: { sb: "1" }, data: "password=x", query_string: "code=123" },
    exception: { values: [{ type: "TypeError", value: "bad ada@uni.edu", stacktrace: { frames: [{ function: "save", lineno: 4, vars: { name: "Ada" } }] } }] },
    breadcrumbs: [
      { category: "console", message: "Ada wrote an answer" }, { category: "ui.click", message: "button[name=Ada]" },
      { category: "fetch", data: { url: "https://x.supabase.co/rest/v1/notes?user=1", method: "GET", status_code: 500, body: "secret" } },
    ],
  });
  assert.deepEqual(event.request, { method: "POST", url: "https://scholau.com/verify" });
  assert.deepEqual(event.breadcrumbs.map((c) => c.data), [{ url: "https://x.supabase.co/rest/v1/notes", method: "GET", status_code: 500 }]);
  assert.equal(event.exception.values[0].stacktrace.frames[0].function, "save");
  assert.doesNotMatch(JSON.stringify(event), /ada|1\.2\.3\.4|secret|password|"sb"|u1|host/i);
});
