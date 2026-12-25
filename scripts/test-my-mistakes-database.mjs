import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// Missed questions come back three days later, then a week after a right answer, then stay away.
const { db, admin, student, login, rpc } = await createEditorialTestDatabase();
const one=async(sql,args=[])=>(await db.query(sql,args)).rows[0];
const asOwner=async fn=>{await db.exec('reset role;set session_replication_role=replica');const value=await fn();await db.exec('set session_replication_role=origin');await login(student);return value;};
const reason='SECRET-REASON';
const mistakes=async()=>{const value=await rpc('get_my_mistakes_v1');const text=JSON.stringify(value);for(const word of [reason,'correct','explanation','secret answer'])assert.ok(!text.includes(word),`The list leaked ${word}`);return value;};
const check=(version,option,text=null,key=randomUUID())=>rpc('check_my_mistake_v1',[version,option,text,key]);
try {
  const {id:offering,course_id:course}=await one("select id,course_id from public.course_offerings where status='published' order by id limit 1");
  const assessment=randomUUID(),version=randomUUID();
  const question=async(name,format='standard',pool='learning')=>{
    const q={id:randomUUID(),v:randomUUID(),right:randomUUID(),wrong:randomUUID()};
    await db.query('insert into public.questions(id,course_id,pool,logical_key) values($1,$2,$3,$4)',[q.id,course,pool,`mistake-${name}`]);
    await db.query("insert into public.question_versions(id,question_id,version,prompt,difficulty,usage,status,answer_format,source_reference,reviewed_by,published_at) values($1,$2,1,$3,'beginner',array['practice'],'published',$4,'Source',$5,now())",[q.v,q.id,`Prompt ${name}`,format,admin]);
    if(format==='fill_in_gap') await db.query('insert into private.question_answer_keys(question_version_id,explanation,gap_answers) values($1,$2,$3)',[q.v,reason,JSON.stringify([{accepted_answers:['secret answer']}])]);
    else {
      await db.query("insert into public.question_options(id,question_version_id,label,body,position) values($1,$3,'A','Yes',1),($2,$3,'B','No',2)",[q.right,q.wrong,q.v]);
      await db.query('insert into private.question_answer_keys(question_version_id,correct_option_id,explanation) values($1,$2,$3)',[q.v,q.right,reason]);
      await db.query('insert into private.question_option_explanations values($1,$2,$4),($1,$3,$4)',[q.v,q.right,q.wrong,reason]);
    }
    return q;
  };
  const attempt=async(answers,{days=0,status='submitted',user=student,mode='after_submit'}={})=>{
    const id=randomUUID();
    await db.query("insert into public.assessment_attempts(id,user_id,offering_id,assessment_id,assessment_version_id,request_key,status,started_at,finalized_at,scoring_version,feedback_mode,total_count) values($1,$2,$3,$4,$5,$6,$7,now()-make_interval(days=>$8),case when $7='active' then null else now()-make_interval(days=>$8) end,1,$9,$10)",[id,user,offering,assessment,version,randomUUID(),status,days,mode,answers.length]);
    for(const [i,a] of answers.entries()) {
      await db.query('insert into public.attempt_questions(attempt_id,question_version_id,position,option_order) values($1,$2,$3,$4)',[id,a.q.v,i+1,a.text?[]:[a.q.right,a.q.wrong]]);
      await db.query('insert into public.attempt_answers(attempt_id,question_version_id,option_id,text_answer,answer_revision,received_at,is_correct) values($1,$2,$3,$4,1,now(),$5)',[id,a.q.v,a.text?null:a.right?a.q.right:a.q.wrong,a.text??null,status==='active'?null:Boolean(a.right)]);
    }
    return id;
  };
  let old,fresh,gap,known,remembered,battle,right,running;
  await asOwner(async()=>{
    await db.query('insert into public.enrollments(user_id,offering_id) values($1,$2)',[student,offering]);
    await db.query("insert into public.user_roles(user_id,role) values($1,'student') on conflict do nothing",[student]);
    old=await question('old');fresh=await question('fresh');gap=await question('gap','fill_in_gap');right=await question('right');
    known=await question('same-day');remembered=await question('remembered');battle=await question('battle','standard','battle');running=await question('running');
    await attempt([{q:old},{q:gap,text:'nope'},{q:known},{q:remembered},{q:battle},{q:running},{q:right,right:true}],{days:5});
    await attempt([{q:known,right:true}],{days:5});
    await attempt([{q:remembered,right:true}],{days:1});
    await attempt([{q:fresh}],{days:1});
    await attempt([{q:right}],{days:5,status:'voided'});
  });

  let list=await mistakes();
  const names=items=>items.map(i=>i.prompt.replace('Prompt ','')).sort();
  assert.deepEqual(names(list.due),['gap','old','running','same-day'],'A right answer on the same day does not clear a miss');
  assert.deepEqual(names(list.waiting),['fresh']);
  assert.equal(list.due_count,4);assert.equal(list.waiting_count,1);
  assert.equal(list.due.find(i=>i.prompt==='Prompt old').options.length,2);
  assert.ok(!('options' in list.waiting[0]));

  // Only questions that are due can be checked, and never one in a quiz that is still open.
  await assert.rejects(()=>check(fresh.v,fresh.right),/NOT_FOUND/);
  await assert.rejects(()=>check(right.v,right.right),/NOT_FOUND/);
  await assert.rejects(()=>check(battle.v,battle.right),/NOT_FOUND/);
  await assert.rejects(()=>check(old.v,fresh.right),/VALIDATION_FAILED/);
  await assert.rejects(()=>check(gap.v,null,' '),/VALIDATION_FAILED/);
  const open=await asOwner(()=>attempt([{q:running}],{status:'active'}));
  assert.ok(!names((await mistakes()).due).includes('running'));
  await assert.rejects(()=>check(running.v,running.right),/NOT_FOUND/);
  await asOwner(()=>db.query("update public.assessment_attempts set status='submitted',finalized_at=now()-interval '4 days' where id=$1",[open]));

  // Right, a week later right again, then gone. A retried request gives the same answer.
  const key=randomUUID();
  const first=await check(old.v,old.right,null,key);
  assert.equal(first.is_correct,true);assert.equal(first.explanation,reason);assert.equal(first.option_explanations[old.wrong],reason);
  assert.equal(Math.round((new Date(first.due_at)-Date.now())/864e5),7);
  assert.equal((await check(old.v,old.right,null,key)).due_at,first.due_at);
  await assert.rejects(()=>check(old.v,old.right),/NOT_FOUND/);
  const pass=(q,days)=>asOwner(()=>db.query('update private.mistake_reviews set reviewed_at=reviewed_at-make_interval(days=>$2),due_at=due_at-make_interval(days=>$2) where question_id=$1',[q.id,days]));
  // Moving time back must not pass the original miss, so move that too.
  await asOwner(()=>db.query("update public.assessment_attempts set started_at=started_at-interval '30 days',finalized_at=finalized_at-interval '30 days' where status='submitted' and finalized_at<now()-interval '2 days'"));
  await pass(old,7);
  assert.equal((await check(old.v,old.right)).due_at,null);
  list=await mistakes();
  assert.ok(![...names(list.due),...names(list.waiting)].includes('old'));

  // Wrong again: back in three days. Blanks accept spacing and capitals.
  const wrong=await check(gap.v,null,'still wrong');
  assert.equal(wrong.is_correct,false);assert.equal(wrong.correct_text_answer,'secret answer');
  assert.equal(Math.round((new Date(wrong.due_at)-Date.now())/864e5),3);
  await pass(gap,3);
  assert.equal((await check(gap.v,null,'  Secret  ANSWER ')).is_correct,true);

  // Missing it again in a quiz starts over, even after it was cleared.
  await asOwner(()=>attempt([{q:old}]));
  assert.ok(names((await mistakes()).waiting).includes('old'));

  // Other people, visitors and dropped courses see nothing.
  await login(admin);assert.equal((await mistakes()).due_count,0);
  await assert.rejects(()=>check(known.v,known.right),/NOT_FOUND/);
  await assert.rejects(()=>db.query('select * from private.mistake_reviews'),/permission denied/);
  await db.exec('reset role;set role anon');await assert.rejects(()=>rpc('get_my_mistakes_v1'),/permission denied/);
  await asOwner(()=>db.query('update public.enrollments set ended_at=now() where user_id=$1',[student]));
  assert.equal((await mistakes()).due_count,0);
  console.log('My mistakes timing, privacy, grading and retry safety passed.');
} finally { await db.close(); }
