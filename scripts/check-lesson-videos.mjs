/**
 * Asks YouTube whether every lesson video still exists and may be shown inside the app.
 * Run it from the repository root on a computer that can open YouTube:
 *   node scripts/check-lesson-videos.mjs            shows the result
 *   node scripts/check-lesson-videos.mjs --titles   also writes YouTube's own titles into the library
 */
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'apps/web/components/lesson/curated-video-library.ts';
let source = readFileSync(path, 'utf8');
const videos = new Map();
let lesson = '';
for (const line of source.split('\n')) {
  const heading = line.match(/^ {2}"(.+)": \[/);
  if (heading) lesson = heading[1];
  const video = line.match(/youtube_id: "([^"]+)", title: ("(?:[^"\\]|\\.)*")(, start_seconds)?/);
  if (video) videos.set(video[1], [...(videos.get(video[1]) ?? []), { lesson, title: video[2], clip: Boolean(video[3]) }]);
}

const problems = [];
let answered = 0;
for (const [id, uses] of videos) {
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  const response = await fetch(url).catch(() => null);
  if (!response || response.status === 403 || response.status === 429 || response.status >= 500) { problems.push(`${id}: no answer from YouTube${response ? ` (${response.status})` : ''}`); continue; }
  answered += 1;
  const lessons = uses.map((use) => use.lesson).join('; ');
  // 401 means the owner does not allow the video on other sites. 400 and 404 mean that it is gone.
  if (!response.ok) { problems.push(`${id}: ${response.status === 401 ? 'cannot be shown in the app' : 'not found'}. Lessons: ${lessons}`); continue; }
  const { title, author_name: channel } = await response.json();
  console.log(`${lessons}\n    ${title} | ${channel}`);
  // A clip keeps its own title, because it names the part of the video that is shown.
  if (process.argv.includes('--titles')) for (const use of uses) if (!use.clip) {
    source = source.replace(`youtube_id: "${id}", title: ${use.title} }`, () => `youtube_id: "${id}", title: ${JSON.stringify(`${title} | ${channel}`)} }`);
  }
}
if (process.argv.includes('--titles')) writeFileSync(path, source);
console.log(`\n${videos.size} videos, ${answered} answered, ${problems.length} with a problem.`);
for (const problem of problems) console.log(`- ${problem}`);
if (problems.length) process.exitCode = 1;
