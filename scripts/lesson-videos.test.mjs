import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const library = readFileSync('apps/web/components/lesson/curated-video-library.ts', 'utf8');
const covered = new Set([...library.matchAll(/^ {2}(".+"): \[$/gm)].map((match) => JSON.parse(match[1])));

function lessonTitles(value, titles = new Set()) {
  if (Array.isArray(value)) value.forEach((item) => lessonTitles(item, titles));
  else if (value && typeof value === 'object') {
    if (value.title && value.objective && value.blocks) titles.add(value.title.trim());
    Object.values(value).forEach((item) => lessonTitles(item, titles));
  }
  return titles;
}

test('every lesson in the content files has a video', () => {
  const files = readdirSync('supabase/content', { recursive: true }).filter((name) => name.endsWith('.json')).map((name) => `supabase/content/${name}`);
  const titles = new Set();
  for (const file of [...files, 'apps/web/lib/public-courses/catalog.json']) lessonTitles(JSON.parse(readFileSync(file, 'utf8')), titles);
  assert.ok(titles.size > 150, `only ${titles.size} lessons were found`);
  assert.deepEqual([...titles].filter((title) => !covered.has(title)), []);
});

// Titles published in the live database on 2026-12-25. Add new lessons here when they are published.
test('every lesson published in the live app has a video', () => {
  const titles = JSON.parse(readFileSync('scripts/live-lesson-titles.json', 'utf8'));
  assert.deepEqual(titles.filter((title) => !covered.has(title)), []);
});

test('video ids are well formed', () => {
  for (const [, id] of library.matchAll(/youtube_id: "([^"]*)"/g)) assert.match(id, /^[\w-]{11}$/);
});
