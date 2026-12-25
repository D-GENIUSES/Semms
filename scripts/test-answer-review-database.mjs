import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// The checked answers reach students as a new revision, and nothing edited since the check is touched.
const { db, admin } = await createEditorialTestDatabase();
const rows=async(sql,args=[])=>(await db.query(sql,args)).rows;
const one=async(sql,args=[])=>(await rows(sql,args))[0];
const migration=readFileSync('supabase/migrations/20261225001000_answer_review.sql','utf8');
const seed=JSON.parse(readFileSync('apps/web/data/past-papers.json','utf8'));
const corrections=JSON.parse(readFileSync('supabase/content/answer-review-20261225/past-paper-corrections.json','utf8'));
try {
  await db.exec('reset role;set session_replication_role=replica');
  const {course_id:course,university_id:university}=await one('select course_id,university_id from public.course_offerings order by id limit 1');
  const paper=id=>{const found=seed.find(item=>item.id===id);return {...found,questions:found.questions.map((q,i)=>({id:`${id}-q${i+1}`,...q}))};};
  const put=async(document,{live=document,revision=1}={})=>{
    await db.query('delete from private.past_paper_audit where paper_id=$1',[document.id]);await db.query('delete from private.past_paper_versions where paper_id=$1',[document.id]);await db.query('delete from private.past_paper_bank where id=$1',[document.id]);
    await db.query('insert into private.past_paper_bank(id,university_id,course_id,draft,revision,published_revision) values($1,$2,$3,$4,$5,1)',[document.id,university,course,JSON.stringify(document),revision]);
    await db.query('insert into private.past_paper_versions(paper_id,revision,university_id,course_id,department_ids,document) values($1,1,$2,$3,$4,$5)',[document.id,university,course,[],JSON.stringify(live)]);
  };
  const live=async id=>(await one('select b.revision,b.published_revision,b.draft,v.document from private.past_paper_bank b join private.past_paper_versions v on v.paper_id=b.id and v.revision=b.published_revision where b.id=$1',[id]));
  const gst=paper('gst-112-practice');
  const edited=structuredClone(gst);edited.questions[1].prompt='Someone rewrote this question.';
  await put(edited);
  const draftAhead=paper('ges-112-2021-2022'),shown=structuredClone(draftAhead);draftAhead.title='Unpublished title';
  await put(draftAhead,{live:shown,revision:2});

  const question=async(key,prompt,options,correct,code)=>{
    const id=randomUUID(),version=randomUUID(),ids=options.map(()=>randomUUID());
    const owner=code?(await one('select id from public.courses where code=$1',[code]))?.id??randomUUID():course;
    if(code) await db.query('insert into public.courses(id,code,title) values($1,$2,$2) on conflict do nothing',[owner,code]);
    await db.query("insert into public.questions(id,course_id,pool,logical_key) values($1,$2,'learning',$3)",[id,owner,key]);
    await db.query("insert into public.question_versions(id,question_id,version,prompt,difficulty,usage,status,source_reference,reviewed_by,published_at) values($1,$2,1,$3,'beginner',array['practice'],'published','test',$4,now())",[version,id,prompt,admin]);
    for(const [i,body] of options.entries()) await db.query('insert into public.question_options(id,question_version_id,label,body,position) values($1,$2,$3,$4,$5)',[ids[i],version,'ABCD'[i],body,i+1]);
    await db.query("insert into private.question_answer_keys(question_version_id,correct_option_id,explanation) values($1,$2,'x')",[version,ids[correct]]);
    return version;
  };
  const sample=seed.find(item=>item.id==='gst-112-practice').questions[2];
  const same=await question('review-same',sample.prompt,[...sample.options].reverse(),sample.options.length-1-sample.correct);
  const otherKey=await question('review-other-key',sample.prompt,sample.options,(sample.correct+1)%sample.options.length);
  const otherOptions=await question('review-other-options',sample.prompt,[...sample.options.slice(1),'Something new'],0);
  const retired=await question('sta112-q193-practice','Label question',['a','b'],0,'STA 112');
  await db.query("delete from public.topic_check_items where course_code='STA 112' and topic_key='review'");
  for(const [position,key] of [[1,'sta112-q193-practice'],[2,'sta112-q194-practice']]) await db.query("insert into public.topic_check_items(course_code,topic_key,topic_title,kind,position,logical_question_key) values('STA 112','review','Review','pre',$1,$2)",[position,key]);

  await db.exec('set session_replication_role=origin');
  await db.exec(migration);

  const now=await live(gst.id);
  const removed=corrections.filter(c=>c.action==='remove'&&c.question_id.startsWith('gst-112-practice-q'));
  assert.equal(now.revision,2);assert.equal(now.published_revision,2);assert.equal(now.document.revision,2);
  assert.equal(now.document.questions.length,85-removed.length);
  const byId=new Map(now.document.questions.map(q=>[q.id,q]));
  assert.equal(byId.get('gst-112-practice-q2').prompt,'Someone rewrote this question.','An edited question is left alone');
  assert.ok(!('option_explanations' in byId.get('gst-112-practice-q2')));
  for(const c of corrections.filter(c=>c.question_id.startsWith('gst-112-practice-q')&&c.question_id!=='gst-112-practice-q2')) {
    const q=byId.get(c.question_id);
    if(c.action==='remove') {assert.equal(q,undefined);continue;}
    for(const [field,value] of Object.entries(c.new)) assert.deepEqual(q[field],value,`${c.question_id} ${field}`);
  }
  for(const q of now.document.questions) if(q.option_explanations) assert.deepEqual(Object.keys(q.option_explanations).sort(),q.options.map((_,i)=>String(i)),`${q.id} has a reason for each option`);
  await db.query('select private.validate_past_paper($1,false)',[JSON.stringify(now.document)]);
  assert.deepEqual((await one('select document from private.past_paper_versions where paper_id=$1 and revision=1',[gst.id])).document.questions.length,85,'The old revision stays for students who are part way through');

  const ahead=await live('ges-112-2021-2022');
  assert.equal(ahead.document.title,shown.title,'Unpublished edits stay unpublished');assert.equal(ahead.draft.title,'Unpublished title');
  assert.equal(ahead.published_revision,3);assert.equal(ahead.revision,4);

  const reasons=id=>rows('select o.body,e.explanation from private.question_option_explanations e join public.question_options o on o.id=e.option_id where e.question_version_id=$1',[id]);
  assert.equal((await reasons(same)).length,sample.options.length);
  assert.equal((await reasons(otherKey)).length,0);assert.equal((await reasons(otherOptions)).length,0);
  assert.equal((await one('select status from public.question_versions where id=$1',[retired])).status,'retired');
  assert.deepEqual((await rows("select logical_question_key k from public.topic_check_items where topic_key='review'")).map(r=>r.k),['sta112-q194-practice']);

  const before=JSON.stringify(await live(gst.id));
  await db.exec(migration);
  assert.equal(JSON.stringify(await live(gst.id)),before,'Running it twice changes nothing more');
  console.log('Answer review migration: OK');
} finally { await db.close(); }
