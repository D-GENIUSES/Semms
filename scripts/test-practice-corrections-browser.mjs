import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
const runtime=createRequire(resolve('../.legal-test-runtime/package.json'));
const web=createRequire(resolve('apps/web/package.json'));
const {chromium}=runtime('playwright');
const {webpack}=web('next/dist/compiled/webpack/webpack');
const dir=resolve('output/practice-corrections/browser');await mkdir(dir,{recursive:true});
await writeFile(resolve(dir,'loader.cjs'),`const ts=require(${JSON.stringify(web.resolve('typescript'))});module.exports=source=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;`);
await writeFile(resolve(dir,'api.ts'),`export function useSemmsApi(){return {resolvePracticeNotes:async(refs)=>({notes:refs.filter(r=>r.section_id==='section-1').map(r=>({...r,lesson_title:'Addition',section_title:'Adding two numbers'}))})}};export function useReportContent(){return {mutate(){},reset(){}}}`);
await writeFile(resolve(dir,'entry.tsx'),`import React from 'react';import{createRoot}from'react-dom/client';import{QueryClient,QueryClientProvider}from'@tanstack/react-query';import{PracticeCorrection}from'@/components/attempt/practice-correction';import{AnswerReview}from'@/components/attempt/answer-review';
const params=new URLSearchParams(location.search),mode=params.get('mode');const options=[{id:'b',body:'5'},{id:'a',body:'4'},{id:'c',body:'6'},{id:'d',body:'8'}];
const correction={explanation:'Add the two pairs: \\(2 + 2 = 4\\).',option_explanations:{a:'Two pairs contain four objects.',b:'Five would require one extra object beyond the two pairs.',c:'Six is the sum of two and four, rather than two and two.',d:'Eight is twice the total of the two pairs. '+('A long explanation must wrap within the correction card. '.repeat(12))},note_references:mode==='notes'?[{lesson_id:'lesson',lesson_version_id:'version',section_id:'section-1'}]:mode==='stale'?[{lesson_id:'lesson',lesson_version_id:'version',section_id:'missing'}]:[]};
if(mode==='partial')correction.option_explanations={b:'Five would require one extra object beyond the two pairs.'};
const review=<article className="group-box result-question"><h3 className="question-prompt">Where does gas exchange happen in the lungs?</h3><AnswerReview options={['Trachea','Alveoli','Bronchi','Larynx']} correct={1} selected={0} explanation="Gas exchange needs a very thin, moist surface next to blood capillaries." optionExplanations={{0:'The trachea only carries air to and from the lungs. Its wall is thick and held open by cartilage, so gases cannot diffuse across it.',1:'Alveoli have walls one cell thick, wrapped in capillaries, so oxygen diffuses into the blood and carbon dioxide diffuses out.',2:'Bronchi are passages that split the air between the two lungs. Their walls are too thick for diffusion.',3:'The larynx holds the vocal cords. It makes sound and keeps food out of the airway.'}}/></article>;
createRoot(document.getElementById('root')).render(mode==='review'?<QueryClientProvider client={new QueryClient()}>{review}</QueryClientProvider>:<QueryClientProvider client={new QueryClient()}><PracticeCorrection correction={mode==='none'?{}:mode==='legacy'?{explanation:'Existing overall explanation.'}:correction} options={mode==='written'?[]:options} correctOptionId="a" selectedOptionId={mode==='skipped'?null:mode==='correct'?'a':'b'} showUnanswered={mode==='skipped'}/></QueryClientProvider>);`);
await new Promise((done,reject)=>webpack({mode:'development',devtool:false,entry:resolve(dir,'entry.tsx'),output:{path:dir,filename:'bundle.js'},resolve:{extensions:['.tsx','.ts','.js','.mjs'],modules:[resolve('apps/web/node_modules'),'node_modules'],alias:{'@semms/api/react':resolve(dir,'api.ts'),'@':resolve('apps/web')}},module:{rules:[{test:/\.tsx?$/,use:[resolve(dir,'loader.cjs')]}]}},(error,stats)=>error?reject(error):stats.hasErrors()?reject(Error(stats.toString({all:false,errors:true}))):done()));
const css=readdirSync('apps/web/.next/static',{recursive:true}).filter(n=>n.endsWith('.css')).map(n=>readFileSync(resolve('apps/web/.next/static',n),'utf8')).join('\n');
const server=http.createServer(async(req,res)=>{if(req.url==='/bundle.js'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(resolve(dir,'bundle.js')));}else if(req.url==='/style.css'){res.setHeader('Content-Type','text/css');res.end(css);}else{res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><body><script>window.process={env:{}}</script><main style="max-width:760px;margin:auto;padding:16px"><div id="root"></div></main><script src="/bundle.js"></script></body></html>');}});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL??'msedge',headless:true});
try {
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const url=`http://127.0.0.1:${server.address().port}`;
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:1000});await page.goto(url+'?mode=notes');
    await page.getByRole('link',{name:/Read more in course notes/}).waitFor();
    const text=await page.locator('.teach').innerText();
    // The learner's own mistake comes first, then the right answer, then the rest.
    assert.ok(text.includes('Why “5” is wrong')&&text.indexOf('Why “5” is wrong')<text.indexOf('Why “4” is right')&&text.indexOf('Why “4” is right')<text.indexOf('The other options'));
    const others=page.locator('.teach-others').getByRole('listitem');
    assert.equal(await others.count(),2);
    assert.match(await others.first().innerText(),/^C\. 6/);
    const link=page.getByRole('link',{name:/Read more in course notes/});
    assert.equal(await link.getAttribute('target'),'_blank');
    assert.equal(await link.getAttribute('href'),'/study/lessons/lesson?version=version&section=section-1#section-1');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
    await page.screenshot({path:resolve(dir,`correction-${width}.png`),fullPage:true});
  }
  for(const mode of ['correct','skipped','stale','legacy','written','partial','none','review']) {
    await page.goto(url+'?mode='+mode);
    if(mode==='skipped') await page.getByText('Not answered',{exact:true}).waitFor();
    const body=await page.locator('body').innerText();
    assert.equal(/ is wrong/.test(body),['stale','partial','review'].includes(mode),`${mode}: only an explained mistake gets a reason`);
    if(mode==='legacy') assert.match(body,/Why “4” is right\s+Existing overall explanation/);
    if(mode==='legacy'||mode==='written'||mode==='none') assert.equal(await page.locator('.teach-others').count(),0);
    assert.equal(/doesn.t have an explanation yet/.test(body),mode==='none');
    if(mode==='correct') assert.match(body,/Why the others are wrong/);
    if(mode==='review') {
      assert.match(await page.locator('li.answer[data-state=wrong]').innerText(),/Trachea[\s\S]*Your answer/);
      await page.setViewportSize({width:390,height:900});await page.screenshot({path:resolve(dir,'review-390.png'),fullPage:true});
    }
    assert.equal(await page.getByRole('link',{name:/Read more in course notes/}).count(),0);
    assert.ok(!/missing notes|notes unavailable|not yet linked/i.test(await page.locator('body').innerText()));
  }
  assert.deepEqual(errors,[]);console.log('PASS: correction UI at 320/390/768/1440px, shuffled option IDs, mistake first, right answer next, other options after, skipped/written/legacy/partly explained/unexplained questions, marked answer review, note targets and silent omissions.');
} finally {await browser.close();await new Promise(done=>server.close(done));}
