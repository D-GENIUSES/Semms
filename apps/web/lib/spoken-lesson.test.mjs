import assert from "node:assert/strict";
import test from "node:test";
import { spokenLesson, spokenText } from "./spoken-lesson.ts";

test("maths is said in words", () => {
  assert.equal(spokenText("\\(x^2 + 3 = \\frac{a}{b}\\)"), "x squared plus 3 equals a over b");
  assert.equal(spokenText("Area is $\\pi r^2$, so 2 \\times 3 = 6."), "Area is pi r squared, so 2 times 3 equals 6.");
  assert.equal(spokenText("A well-known co-worker"), "A well-known co-worker");
});
test("long text is cut into short pieces and nothing is lost", () => {
  const text = Array.from({ length: 30 }, (_, n) => `This is sentence number ${n} of a long lesson, with a few more words in it`).join(". ") + ".";
  const parts = spokenLesson("Title", [{ blocks: [{ type: "paragraph", text }] }]).slice(1);
  assert.ok(parts.length > 5 && parts.every((part) => part.text.length <= 220));
  assert.equal(parts.map((part) => part.text).join(" "), text);
});
test("decimal numbers stay together and pages are kept", () => {
  const parts = spokenLesson("T", [{ blocks: [{ type: "paragraph", text: "It is 2.5 metres long." }] }, { blocks: [{ type: "list", items: ["One", "Two"] }] }]);
  assert.deepEqual(parts, [{ page: 0, text: "T" }, { page: 0, text: "It is 2.5 metres long." }, { page: 1, text: "One" }, { page: 1, text: "Two" }]);
});
