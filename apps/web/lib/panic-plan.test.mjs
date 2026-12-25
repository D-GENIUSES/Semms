import assert from "node:assert/strict";
import test from "node:test";
import { panicPlan } from "./panic-plan.ts";

const lessons = Array.from({ length: 10 }, (_, n) => ({ lesson_id: `l${n}`, title: `Lesson ${n}`, state: n < 2 ? "completed" : "not_started" }));
const papers = Array.from({ length: 5 }, (_, n) => ({ id: `p${n}`, title: `Paper ${n}`, questionCount: 40 }));
const plan = (extra) => panicPlan({ base: "/c", hoursLeft: 40, lessons, weak: [], mistakesDue: 0, papers, mockId: "m", hasQuestions: true, ...extra });
const ids = (groups) => groups.flatMap((group) => group.tasks.map((task) => task.id));

test("less time means fewer lessons and papers", () => {
  const count = (hoursLeft, prefix) => ids(plan({ hoursLeft })).filter((id) => id.startsWith(prefix)).length;
  assert.deepEqual([40, 20, 5].map((hours) => count(hours, "lesson:")), [6, 3, 0]);
  assert.deepEqual([40, 20, 5].map((hours) => count(hours, "paper:")), [3, 2, 1]);
  assert.ok(!ids(plan({ hoursLeft: 5 })).includes("rest"));
});
test("weak lessons come first and are not listed twice", () => {
  const all = ids(plan({ weak: [{ lesson_id: "l3", title: "Lesson 3" }, { lesson_id: "other-course", title: "X" }], mistakesDue: 2 }));
  assert.deepEqual(all.slice(0, 2), ["mistakes", "lesson:l3"]);
  assert.equal(new Set(all).size, all.length);
  assert.ok(!all.includes("lesson:other-course") && !all.includes("lesson:l0"));
});
test("an empty course gives no empty headings", () => {
  assert.deepEqual(plan({ lessons: [], papers: [], mockId: null, hasQuestions: false, hoursLeft: 3 }), []);
});
