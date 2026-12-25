import assert from "node:assert/strict";
import test from "node:test";
import { averageNeeded, degreeClass, gradeAverage } from "./cgpa.ts";

const course = (units: number, grade: string) => ({ semester: "1", code: "X", units, grade });

test("weights grades by units and skips ungraded courses", () => {
  const result = gradeAverage([course(3, "A"), course(2, "C"), course(1, "")], 5);
  assert.equal(result.units, 5);
  assert.equal(result.average, 21 / 5);
});
test("counts a fail and earlier results", () => {
  assert.equal(gradeAverage([course(3, "F")], 5).average, 0);
  assert.equal(gradeAverage([course(10, "A")], 5, { cgpa: 3, units: 30 }).average, 3.5);
  assert.equal(gradeAverage([course(3, "E")], 4).average, null);
});
test("works out what is needed", () => {
  assert.equal(averageNeeded({ units: 30, points: 90 }, 3.5, 30), 4);
  assert.equal(averageNeeded({ units: 30, points: 150 }, 2, 30), 0);
  assert.equal(averageNeeded({ units: 30, points: 90 }, 4, 0), null);
});
test("names the class of degree", () => {
  assert.equal(degreeClass(4.495, 5), "First Class");
  assert.equal(degreeClass(3.49, 5), "Second Class Lower");
  assert.equal(degreeClass(0.5, 5), null);
  assert.equal(degreeClass(4, 4), null);
});
