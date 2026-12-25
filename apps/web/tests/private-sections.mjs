// Every page folder must be public or listed as needing an account. Run: node apps/web/tests/private-sections.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const web = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const source = readFileSync(join(web, "lib/supabase/proxy.ts"), "utf8");
const names = (pattern) => [...source.match(pattern)[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const known = new Set([
  ...names(/PRIVATE_SECTIONS = new Set\(\[([\s\S]*?)\]\)/),
  ...names(/PUBLIC_PATHS = \[([\s\S]*?)\]/).map((path) => path.split("/")[1]),
]);

const hasPage = (folder) => existsSync(join(folder, "page.tsx")) || existsSync(join(folder, "route.ts"))
  || readdirSync(folder, { withFileTypes: true }).some((entry) => entry.isDirectory() && hasPage(join(folder, entry.name)));
function sections(folder) {
  return readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).flatMap((entry) =>
    entry.name.startsWith("(") ? sections(join(folder, entry.name)) : hasPage(join(folder, entry.name)) ? [entry.name] : []);
}
const served = new Set(["opengraph-image", "twitter-image"]);
const missing = sections(join(web, "app")).filter((name) => !known.has(name) && !served.has(name));
assert.deepEqual(missing, [], `Add these to PRIVATE_SECTIONS or PUBLIC_PATHS in lib/supabase/proxy.ts: ${missing.join(", ")}`);
console.log("PASS: every page folder is public or needs an account.");
