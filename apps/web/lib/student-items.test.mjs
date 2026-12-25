import assert from "node:assert/strict";
import test from "node:test";
import { mergeItems } from "./student-items-merge.ts";

const item = (id, updated, extra = {}) => ({ id, updated, data: { title: `${id}${updated}` }, ...extra });

test("the account's copy replaces what was sent", () => {
  const sent = item("a", 5, { dirty: true });
  assert.deepEqual(mergeItems([sent], [sent], [item("a", 4), item("b", 1)]), [item("a", 4), item("b", 1)]);
});
test("a change made during the save is kept and sent again", () => {
  const sent = item("a", 5, { dirty: true });
  const typed = item("a", 9, { dirty: true });
  assert.deepEqual(mergeItems([typed], [sent], [item("a", 5)]), [typed]);
});
test("something new on this device survives an empty account", () => {
  const added = item("n", 3, { dirty: true });
  assert.deepEqual(mergeItems([added], [], []), [added]);
});
test("something deleted elsewhere goes away here", () => {
  assert.deepEqual(mergeItems([item("a", 2)], [], [item("a", 8, { deleted: true })]), [item("a", 8, { deleted: true })]);
});
