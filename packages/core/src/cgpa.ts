/** Grade points on the two scales Nigerian universities use. */
export const GRADE_SCALES = {
  5: { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 },
  4: { A: 4, B: 3, C: 2, D: 1, F: 0 },
} as const;
export type GradeScale = keyof typeof GRADE_SCALES;
export type CgpaCourse = { semester: string; code: string; units: number; grade: string };
export type EarlierResult = { cgpa: number; units: number };

export function gradePoint(grade: string, scale: GradeScale): number | null {
  const points: Record<string, number> = GRADE_SCALES[scale];
  return points[grade] ?? null;
}

/** Courses without a grade yet are left out. */
export function gradeAverage(courses: readonly CgpaCourse[], scale: GradeScale, earlier?: EarlierResult | null) {
  let units = earlier?.units ?? 0;
  let points = (earlier?.cgpa ?? 0) * units;
  for (const course of courses) {
    const point = gradePoint(course.grade, scale);
    if (point === null) continue;
    units += course.units;
    points += point * course.units;
  }
  return { units, points, average: units ? points / units : null };
}

/** The average needed over the units still to come. Above the top of the scale means it cannot be reached. */
export function averageNeeded(current: { units: number; points: number }, target: number, unitsLeft: number): number | null {
  if (!(unitsLeft > 0)) return null;
  return Math.max(0, (target * (current.units + unitsLeft) - current.points) / unitsLeft);
}

/** Class of degree on the 5-point scale. Schools on a 4-point scale differ too much to name one. */
export function degreeClass(average: number, scale: GradeScale): string | null {
  if (scale !== 5) return null;
  const rounded = Math.round(average * 100) / 100;
  if (rounded >= 4.5) return "First Class";
  if (rounded >= 3.5) return "Second Class Upper";
  if (rounded >= 2.4) return "Second Class Lower";
  if (rounded >= 1.5) return "Third Class";
  return rounded >= 1 ? "Pass" : null;
}
