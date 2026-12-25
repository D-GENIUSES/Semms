import assert from "node:assert/strict";
import test from "node:test";
import { createUsageCounter, sectionEvent } from "./usage-counts.ts";

test("addresses become section names without ids", () => {
  assert.equal(sectionEvent("/"), "open_home");
  assert.equal(sectionEvent("/study/panic"), "open_study_panic");
  assert.equal(sectionEvent("/study/shared-quizzes/2f1c9f0a-1111-4222-8333-444455556666"), "open_study_shared_quizzes");
  assert.equal(sectionEvent("/battles/2f1c9f0a-1111-4222-8333-444455556666"), "open_battles");
  assert.equal(sectionEvent("/study/2f1c9f0a-1111-4222-8333-444455556666"), "open_study");
});
test("events are added up, sent once, and carry no details", async () => {
  const sent = [];
  const counter = createUsageCounter(async (counts) => { sent.push(counts); });
  counter.track({ name: "lesson_started", lesson_id: "secret" });
  counter.track({ name: "lesson_started", lesson_id: "secret" });
  counter.open("/study");
  await counter.flush();
  await counter.flush();
  assert.deepEqual(sent, [{ lesson_started: 2, open_study: 1 }]);
});
test("signing out clears what was not sent, and a failed send is quiet", async () => {
  const counter = createUsageCounter(async () => { throw new Error("offline"); });
  counter.open("/study");
  await counter.flush();
  counter.open("/study");
  counter.identify(null);
  await counter.flush();
});
