/**
 * Puts the checked answers and the reasons for each option into the app's files and writes the migration.
 * Sources: supabase/content/answer-review-20261225. Run from the repository root; running it twice gives the same result.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { practiceContent } from './lib/practice-content.mjs';

const folder = 'supabase/content/answer-review-20261225';
const papersPath = 'apps/web/data/past-papers.json';
const catalogPath = 'apps/web/lib/public-courses/catalog.json';
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const corrections = read(`${folder}/past-paper-corrections.json`);
const drafts = read(`${folder}/explanations.json`);
/** These asked about the study pack's own page labels, which a student never sees. */
const retired = ['sta112-q193-practice', 'sta112-q196-practice', 'sta112-f063-practice'];
const retiredList = retired.map((key) => `'${key}'`).join(', ');

const byKey = new Map(drafts.flatMap((draft) => draft.keys.map((key) => [key, draft])));
const { entries, files, save } = practiceContent();
const papers = [];
const bank = new Map();
const corrected = new Set(corrections.map((item) => item.question_id));
for (const item of corrections) papers.push({ id: item.question_id, ...item.old, set: item.new ?? null });

for (const entry of entries) {
  const draft = byKey.get(`${entry.path}:${entry.key}`);
  if (!draft) continue;
  const reasons = entry.options.map((option) => draft.option_explanations[option.id]);
  if (String(entry.correct) !== String(draft.correct) || reasons.some((reason) => !reason?.trim())) throw new Error(`Draft no longer fits ${entry.key}`);
  if (entry.path === papersPath) {
    // past-papers.json stays as it is: it is the record of what the first import loaded.
    const [paper, index] = entry.key.split(':');
    const id = `${paper}-q${Number(index) + 1}`;
    if (!corrected.has(id)) papers.push({ id, prompt: entry.question.prompt, options: entry.question.options, correct: entry.question.correct, set: { option_explanations: draft.option_explanations } });
  } else entry.question.option_explanations ??= draft.option_explanations;
  const reasonByBody = Object.fromEntries(entry.options.map((option, index) => [option.body, reasons[index]]));
  const correct = entry.options.find((option) => String(option.id) === String(entry.correct)).body;
  const match = JSON.stringify([entry.prompt, correct, Object.keys(reasonByBody).sort()]);
  if (!bank.has(match) && Object.keys(reasonByBody).length === entry.options.length) bank.set(match, { prompt: entry.prompt, correct, reasons: reasonByBody });
}
for (const course of files.get(catalogPath).courses) for (const topic of course.topics) {
  topic.questions = topic.questions.filter((question) => !retired.includes(question.logical_question_key));
}
save(papersPath);

const json = (value) => `$review$${JSON.stringify(value)}$review$::jsonb`;
const template = readFileSync(`${folder}/migration-template.sql`, 'utf8');
const sql = template
  .replace('/*PAPERS*/', () => json(papers))
  .replace('/*BANK*/', () => json([...bank.values()]))
  .replaceAll('/*RETIRED*/', () => retiredList);
writeFileSync('supabase/migrations/20261225001000_answer_review.sql', sql);
console.log({ papers: papers.length, changed: corrections.length, bank: bank.size });
