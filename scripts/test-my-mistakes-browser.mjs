import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import http from "node:http";

// Drives the My mistakes screen, the "This explanation is wrong" report and the admin note links against canned replies.
const runtime = createRequire(resolve(process.env.LECTURER_TEST_RUNTIME ?? "../.legal-test-runtime", "package.json"));
const web = createRequire(resolve("apps/web/package.json"));
const { chromium } = runtime("playwright");
const { webpack } = web("next/dist/compiled/webpack/webpack");
const dir = resolve("output/my-mistakes/browser");
await mkdir(dir, { recursive: true });
await writeFile(resolve(dir, "loader.cjs"), `const ts=require(${JSON.stringify(web.resolve("typescript"))});module.exports=source=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;`);
await writeFile(resolve(dir, "link.tsx"), `export default function Link({href,children,...props}){return <a href={href} {...props}>{children}</a>}`);
await writeFile(resolve(dir, "navigation.ts"), `const params=new URLSearchParams(location.search);export function useSearchParams(){return params};export function usePathname(){return location.pathname};export function useParams(){return {}};export function useRouter(){return {push:()=>{},replace:()=>{}}}`);
await writeFile(resolve(dir, "image.tsx"), `export default function Image({unoptimized,priority,fill,...props}){return <img {...props}/>}`);
await writeFile(resolve(dir, "supabase.ts"), `const reports={select:()=>reports,order:()=>reports,limit:()=>reports,eq:()=>reports,then:(ok,no)=>client.rpc("content_reports",{}).then(ok,no)};export const client={from:()=>reports,auth:{signOut:async()=>({error:null})},rpc:async(name,args)=>{const res=await fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,args,mode:new URLSearchParams(location.search).get('mode')})});return res.json()}};export const getBrowserSupabase=()=>client;`);
await writeFile(resolve(dir, "entry.tsx"), `import React from'react';import{createRoot}from'react-dom/client';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{createSemmsApi}from'@semms/api';import{SemmsApiProvider}from'@semms/api/react';import{StandaloneScreen}from'@/components/shell/screen-bar';import MistakesPage from'@/app/(student)/study/mistakes/page';import ReportsPage from'@/app/admin/reports/page';import{EditorialItemPanel}from'@/components/admin/editorial-item-panel';import{client}from'./supabase';const api=createSemmsApi(client);const qc=new QueryClient({defaultOptions:{queries:{retry:false}}});const path=location.pathname;createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><SemmsApiProvider api={api}>{path==="/reports"?<ReportsPage/>:path==="/question"?<EditorialItemPanel type="question_version" id={new URLSearchParams(location.search).get("id")} onClose={()=>{}} onOpen={()=>{}} returnFocus={null}/>:<StandaloneScreen title="My mistakes" back="/study"><MistakesPage/></StandaloneScreen>}</SemmsApiProvider></QueryClientProvider>);`);
await writeFile(resolve(dir,"css-loader.cjs"), `module.exports=function(source){const prefix=require('node:crypto').createHash('sha1').update(this.resourcePath).digest('hex').slice(0,8);const names=Object.fromEntries([...source.matchAll(/\\.([A-Za-z_][\\w-]*)/g)].map(m=>[m[1],'c'+prefix+'_'+m[1]]));const scoped=source.replace(/\\.([A-Za-z_][\\w-]*)/g,(_,name)=>'.'+names[name]);return 'const style=document.createElement("style");style.textContent='+JSON.stringify(scoped)+';document.head.append(style);export default '+JSON.stringify(names)+';';}`);
await new Promise((done, reject) => webpack({ mode: "development", devtool: false, entry: resolve(dir, "entry.tsx"), output: { path: dir, filename: "bundle.js", publicPath: "/" }, resolve: { extensions: [".tsx", ".ts", ".js", ".mjs"], modules: [resolve("apps/web/node_modules"), "node_modules"], alias: { "next/link": resolve(dir, "link.tsx"), "next/navigation": resolve(dir, "navigation.ts"), "next/image": resolve(dir, "image.tsx"), "@/lib/supabase/browser": resolve(dir, "supabase.ts"), "@": resolve("apps/web") } }, module: { rules: [{test:/\.css$/,use:[resolve(dir,"css-loader.cjs")]},{ test: /\.tsx?$/, use: [resolve(dir, "loader.cjs")] }] } }, (error, stats) => error ? reject(error) : stats.hasErrors() ? reject(Error(stats.toString({ all: false, errors: true }))) : done()));
const css = readdirSync("apps/web/.next/static", { recursive: true }).filter(n => n.endsWith(".css")).map(n => readFileSync(resolve("apps/web/.next/static", n), "utf8")).join("\n");

const soon = days => new Date(Date.now() + days * 86_400_000).toISOString();
const due = [
  { question_version_id: "q1", course_code: "BIO 101", topic: "Breathing", prompt: "Where does gas exchange happen in the lungs?", answer_format: "standard", missed_at: soon(-3), options: [{ id: "a", body: "Trachea" }, { id: "b", body: "Alveoli" }, { id: "c", body: "Bronchi" }] },
  { question_version_id: "q2", course_code: "CHM 101", topic: null, prompt: "Common salt is sodium ____.", answer_format: "fill_in_gap", missed_at: soon(-4), options: [] },
  { question_version_id: "q3", course_code: "BIO 101", topic: "Breathing", prompt: "Answered on another phone?", answer_format: "standard", missed_at: soon(-4), options: [{ id: "x", body: "Yes" }, { id: "y", body: "No" }] },
];
const waiting = [{ question_version_id: "q4", course_code: "PHY 101", topic: "Motion", prompt: "What is the unit of force?", due_at: soon(4.5) }];
const blocks = [{ type: "heading", text: "Breathing", level: 2 }, { type: "paragraph", text: "Air reaches the alveoli." }, { type: "checkpoint", question: "?", options: ["a", "b"], correct_index: 0, explanation: "x" }];
const item = (id, type, status, title) => ({ id, logical_id: `logical-${id}`, entity_type: type, course_id: "course", title, status, version: 1, revision: 1, created_at: soon(0) });
const question = status => ({ item: item(status, "question_version", status, "Where does gas exchange happen?"), review: { state: "not_reviewed", assignee_id: null }, notes: [], document: { id: status, prompt: "Where does gas exchange happen?", difficulty: "beginner", usage: ["practice"], answer_format: "standard", source_reference: "Book", note_references: [], options: [{ id: "a", label: "A", body: "Trachea", position: 1, steps: [], explanation: "It only carries air." }, { id: "b", label: "B", body: "Alveoli", position: 2, steps: [] }], answer: { correct_option_id: "b", explanation: "Thin walls.", gap_answers: null } } });
let calls = [], offline = 0;
function reply(name, args, mode) {
  calls.push({ name, args });
  if (name === "get_my_mistakes_v1") {
    if (mode === "missing") return { data: null, error: { message: "Could not find the function", code: "PGRST202" }, status: 404 };
    if (mode === "empty") return { data: { due_count: 0, waiting_count: 0, due: [], waiting: [] } };
    const done = calls.filter(c => c.name === "check_my_mistake_v1").length > 0;
    return { data: { due_count: done ? 0 : 12, waiting_count: done ? 3 : 1, due: done ? [] : due, waiting } };
  }
  if (name === "check_my_mistake_v1") {
    if (offline-- > 0) return { data: null, error: { message: "offline", code: "XX" }, status: 500 };
    if (args.p_question_version_id === "q1") return { data: { is_correct: args.p_option_id === "b", correct_option_id: "b", correct_text_answer: null, explanation: "Gas exchange needs a very thin, moist surface.", steps: [], option_explanations: { a: "The trachea only carries air. Its wall is thick, so gases cannot cross it.", b: "Alveoli have walls one cell thick, wrapped in capillaries.", c: "Bronchi only split the air between the lungs." }, note_references: [], due_at: soon(3) } };
    if (args.p_question_version_id === "q2") return { data: { is_correct: args.p_text_answer === "chloride", correct_option_id: null, correct_text_answer: "chloride", explanation: "Sodium and chlorine make sodium chloride.", steps: [], option_explanations: {}, note_references: [], due_at: soon(7) } };
    return { data: null, error: { message: "gone", code: "PGRST202" }, status: 404 };
  }
  if (name === "report_content_v1") return { data: { report_id: "r", state: "open", created_at: soon(0) } };
  if (name === "content_reports") return { data: [{ id: "r", target_type: "question", target_id: "published", category: "incorrect", note: "The wall is thin.\n\nQuestion reference: Explanation", state: "open", created_at: soon(0), resolution: null }] };
  if (name === "admin_editorial_context_v1") return { data: { courses: [], reviewers: [], views: [], counts: {} } };
  if (name === "admin_editorial_list_v1") return { data: { items: [item("note", "lesson_version", "published", "The lungs")], total: 1 } };
  if (name === "admin_editorial_item_v1") return { data: args.p_id === "note" ? { item: item("note", "lesson_version", "published", "The lungs"), review: { state: "approved" }, notes: [], document: { id: "note", title: "The lungs", blocks } } : question(args.p_id) };
  if (name === "admin_editorial_mutate_v1") return { data: question("draft") };
  return { data: {} };
}
const server = http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/rpc") {
    let body = ""; for await (const chunk of req) body += chunk;
    const { name, args, mode } = JSON.parse(body);
    res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ error: null, status: 200, ...reply(name, args, mode) }));
  } else if (path === "/bundle.js") { res.setHeader("Content-Type", "text/javascript"); res.end(await readFile(resolve(dir, "bundle.js"))); }
  else if (path === "/style.css") { res.setHeader("Content-Type", "text/css"); res.end(css); }
  else { res.setHeader("Content-Type", "text/html"); res.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><body><div id="root"></div><script src="/bundle.js"></script></body></html>'); }
});
await new Promise(done => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "msedge", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const shot = name => page.screenshot({ path: resolve(dir, `${name}.png`) });
  const button = name => page.getByRole("button", { name, exact: true });
  const last = name => calls.filter(c => c.name === name).at(-1)?.args;

  await page.goto(`${url}/?mode=missing`); await page.getByText("Not ready yet").waitFor();
  await page.goto(`${url}/?mode=empty`); await page.getByText("No mistakes to go over").waitFor(); await shot("empty");

  await page.goto(url);
  await page.getByText("The first 3 of 12").waitFor(); await page.getByText("In 5 days").waitFor(); await shot("list");
  await button("Try 3 questions").click();
  assert.equal(await button("Check answer").isDisabled(), true);
  await page.getByText("Trachea").click();
  // A failed check keeps the answer, and trying again sends the same request.
  offline = 9; await button("Check answer").click(); await button("Try again").waitFor({ timeout: 20000 });
  const key = last("check_my_mistake_v1").p_request_key;
  offline = 0; await button("Try again").click();
  await page.getByText("Why “Trachea” is wrong").waitFor(); await page.getByText("Why “Alveoli” is right").waitFor();
  assert.equal(last("check_my_mistake_v1").p_request_key, key, "Trying again repeats the same request");
  await page.evaluate(() => scrollTo(0, 9999)); await shot("wrong");

  await button("This explanation is wrong").click();
  await page.getByRole("dialog").waitFor(); assert.equal(await page.getByRole("dialog").getByRole("combobox").count(), 0);
  await button("Send report").click(); assert.equal(last("report_content_v1"), undefined, "An empty report is not sent");
  await page.getByLabel("What is wrong with it?").fill("The wall is thin."); await shot("report");
  await button("Send report").click(); await page.getByText("Thanks: your report was sent").waitFor();
  const report = last("report_content_v1");
  assert.deepEqual([report.p_target_type, report.p_target_id, report.p_category], ["question", "q1", "incorrect"]); assert.match(report.p_note, /Explanation$/);
  await button("Done").click();

  await button("Next question").click();
  await page.getByLabel("Fill in the blank").fill(" chloride "); await button("Check answer").click();
  await page.getByText("Correct", { exact: true }).waitFor(); assert.equal(last("check_my_mistake_v1").p_text_answer, "chloride");
  await button("Next question").click(); await page.getByText("Yes", { exact: true }).click(); await button("Check answer").click();
  await page.getByText("isn't waiting for you any more").waitFor(); await button("Finish").click();
  await page.getByText("You got 1 of 2 right").waitFor(); await shot("done");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "No sideways scrolling");

  await page.setViewportSize({ width: 1280, height: 720 }); calls = []; await page.goto(url); await button("Try 3 questions").waitFor(); await shot("list-desktop");

  await page.goto(`${url}/reports`);
  assert.match(await page.getByRole("link", { name: "Open question" }).first().getAttribute("href"), /entity=question_version&selected=published/);

  // Published question: every option needs a reason, then the note link saves with them.
  await page.goto(`${url}/question?id=published`); await page.getByText("Explanations and note links").click();
  assert.equal(await button("Save explanations").isDisabled(), true);
  await page.getByLabel("Why B is right").fill("Walls one cell thick.");
  await page.getByRole("combobox", { name: /^Note/ }).selectOption({ label: "The lungs" });
  await page.getByRole("combobox", { name: /^Part of the note/ }).selectOption({ label: "Breathing" });
  await button("Add link").click(); await page.getByText("The lungs, Breathing").waitFor(); await shot("note-links");
  await button("Save explanations").click(); await page.getByText("Students see this straight away").waitFor();
  const saved = last("admin_save_practice_correction_v1"), link = [{ lesson_id: "logical-note", lesson_version_id: "note", section_id: "section-1" }];
  assert.deepEqual(saved.p_references, link); assert.deepEqual(saved.p_options.map(o => o.explanation), ["It only carries air.", "Walls one cell thick."]);

  await page.goto(`${url}/question?id=draft`);
  await page.getByRole("combobox", { name: /^Note/ }).selectOption({ label: "The lungs" });
  await page.getByRole("combobox", { name: /^Part of the note/ }).selectOption({ label: "Section 2: Air reaches the alveoli." });
  await button("Add link").click(); await button("Preview changes").click(); await button("Save draft").click();
  await page.getByText("Draft saved").waitFor();
  assert.equal(last("admin_editorial_mutate_v1").p_data.note_references[0].section_id, "section-2");
  assert.deepEqual(errors, []);
  console.log("PASS: my mistakes list, retry after a failed check, blanks, questions already done elsewhere, explanation reports, admin links and note links.");
} finally { await browser.close(); await new Promise(done => server.close(done)); }
