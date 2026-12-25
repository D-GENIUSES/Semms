import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// Saved notes and tasks, shared quizzes, mistakes from everywhere, written assignments, AI limits and usage counts.
const { db, admin, student, login, rpc } = await createEditorialTestDatabase();
const rows=async(sql,args=[])=>(await db.query(sql,args)).rows;
const one=async(sql,args=[])=>(await rows(sql,args))[0];
const as=async(uid,fn)=>{await login(uid);try{return await fn();}finally{await login(student);}};
const asOwner=async fn=>{await db.exec('reset role;set session_replication_role=replica');const value=await fn();await db.exec('set session_replication_role=origin');await login(student);return value;};
const later=days=>new Date(Date.now()+days*864e5).toISOString();
const friend=randomUUID(),lecturer=randomUUID(),outsider=randomUUID();
try {
  const {id:offering,course_id:course}=await one("select o.id,o.course_id from public.course_offerings o where o.status='published' order by o.id limit 1");
  const lesson=randomUUID(),questions=[];
  await db.exec('reset role');
  for(const [id,name] of [[friend,'Friend'],[lecturer,'Lecturer'],[outsider,'Outsider']])
    await db.query('insert into auth.users(id,email_confirmed_at,email,raw_user_meta_data) values($1,now(),$2,$3)',[id,`${name}@test.invalid`,JSON.stringify({display_name:name,terms_accepted:true,terms_version:'2026-10-19-draft-1',privacy_version:'2026-10-19-draft-1',age_declaration:'adult'})]);
  await asOwner(async()=>{
    for(const id of [student,friend]) await db.query('insert into public.enrollments(user_id,offering_id) values($1,$2) on conflict do nothing',[id,offering]);
    await db.query('delete from public.enrollments where user_id=$1',[outsider]);
    await db.query("insert into public.user_roles(user_id,role) values($1,'lecturer')",[lecturer]);
    await db.query('insert into public.lecturer_course_assignments(user_id,offering_id) values($1,$2)',[lecturer,offering]);
    const topicModule=randomUUID();
    await db.query("insert into public.modules(id,course_id,title,position) values($1,$2,'Shared module',900)",[topicModule,course]);
    await db.query('insert into public.lessons(id,course_id,module_id,position) values($1,$2,$3,900)',[lesson,course,topicModule]);
    await db.query("insert into public.lesson_versions(lesson_id,version,title,objective,blocks,estimated_minutes,source_reference,status,reviewed_by,published_at) values($1,1,'Shared topic','Know it','[]',3,'Source','published',$2,now())",[lesson,admin]);
    for(let n=0;n<4;n++){
      const q={id:randomUUID(),v:randomUUID(),options:Array.from({length:4},()=>randomUUID())};questions.push(q);
      await db.query("insert into public.questions(id,course_id,lesson_id,pool,logical_key) values($1,$2,$3,'learning',$4)",[q.id,course,lesson,`shared-${n}`]);
      await db.query("insert into public.question_versions(id,question_id,version,prompt,difficulty,usage,status,answer_format,source_reference,reviewed_by,published_at) values($1,$2,1,$3,'beginner',array['practice'],'published','standard','Source',$4,now())",[q.v,q.id,`Shared ${n}`,admin]);
      for(const [i,o] of q.options.entries()) await db.query('insert into public.question_options(id,question_version_id,label,body,position) values($1,$2,$3,$4,$5)',[o,q.v,'ABCD'[i],`Choice ${i}`,i+1]);
      await db.query("insert into private.question_answer_keys(question_version_id,correct_option_id,explanation) values($1,$2,'SECRET-REASON')",[q.v,q.options[0]]);
    }
  });

  // Notes: newest change wins, deletions stick, other people never see them, a fast clock cannot lock an item.
  const sync=(items,kind='note',scope=offering)=>rpc('sync_my_items_v1',[kind,scope,JSON.stringify(items)]).then(r=>r.items);
  const now=Date.now();
  await sync([{id:'a',updated:now-5000,data:{title:'First'}},{id:'b',updated:now-5000,data:{title:'Second'}}]);
  assert.equal((await sync([{id:'a',updated:now-9000,data:{title:'Older'}}])).find(i=>i.id==='a').data.title,'First');
  assert.equal((await sync([{id:'a',updated:now-1000,data:{title:'Newer'}}])).find(i=>i.id==='a').data.title,'Newer');
  assert.equal((await sync([{id:'b',updated:now-1000,deleted:true,data:{title:'x'}}])).find(i=>i.id==='b').deleted,true);
  assert.equal((await sync([{id:'b',updated:now-2000,data:{title:'Back'}}])).find(i=>i.id==='b').deleted,true);
  await sync([{id:'c',updated:now*10,data:{title:'Future'}}]);
  assert.ok((await sync([])).find(i=>i.id==='c').updated<=Date.now()+1000);
  assert.deepEqual(await sync([],'planner',''),[]);
  assert.deepEqual(await as(friend,()=>sync([])),[]);
  await assert.rejects(()=>sync([{id:'d',updated:now,data:{body:'x'.repeat(210000)}}]),/VALIDATION_FAILED/);
  await assert.rejects(()=>sync([{id:'d',updated:'now',data:{}}]),/VALIDATION_FAILED/);
  await assert.rejects(()=>sync([],'secrets',''),/VALIDATION_FAILED/);

  // Shared quiz: same questions for everyone, answers and scores only after handing in, one try each.
  const key=randomUUID();
  const make=(count=4,k=randomUUID())=>rpc('create_shared_quiz_v1',[offering,`{${lesson}}`,count,'Revision with friends',k]);
  const quiz=await make(4,key);
  assert.equal((await make(4,key)).id,quiz.id);
  await assert.rejects(()=>make(10),/VALIDATION_FAILED/);
  await assert.rejects(()=>as(outsider,()=>make()),/NOT_ENROLLED/);
  const seen=await as(friend,()=>rpc('get_shared_quiz_v1',[quiz.id]));
  assert.deepEqual(seen.questions.map(q=>q.question_version_id),quiz.questions.map(q=>q.question_version_id));
  assert.ok(!JSON.stringify(seen).includes('SECRET')&&!JSON.stringify(seen).includes('correct_option_id'));
  assert.equal((await as(outsider,()=>rpc('get_shared_quiz_v1',[quiz.id]))).question_count,4,'Anyone signed in with the link can play');
  const answers=(right)=>JSON.stringify(Object.fromEntries(questions.map((q,i)=>[q.v,q.options[i<right?0:1]])));
  await assert.rejects(()=>rpc('submit_shared_quiz_v1',[quiz.id,JSON.stringify({[questions[0].v]:questions[1].options[0]})]),/VALIDATION_FAILED/);
  const mine=await rpc('submit_shared_quiz_v1',[quiz.id,answers(3)]);
  assert.equal(mine.my_score,3);assert.equal(mine.questions.find(q=>q.question_version_id===questions[0].v).explanation,'SECRET-REASON');
  assert.equal((await rpc('submit_shared_quiz_v1',[quiz.id,answers(4)])).my_score,3,'The first try stands');
  assert.deepEqual((await as(friend,()=>rpc('get_shared_quiz_v1',[quiz.id]))).scores,[]);
  const theirs=await as(friend,()=>rpc('submit_shared_quiz_v1',[quiz.id,answers(4)]));
  assert.deepEqual(theirs.scores.map(s=>[s.score,s.is_me]),[[4,true],[3,false]]);
  assert.equal((await rpc('list_my_shared_quizzes_v1')).items[0].entry_count,2);
  await asOwner(()=>db.query("update private.shared_quizzes set closes_at=now()-interval '1 minute' where id=$1",[quiz.id]));
  await assert.rejects(()=>as(outsider,()=>rpc('submit_shared_quiz_v1',[quiz.id,answers(4)])),/DEADLINE_PASSED/);

  // Mistakes: a shared quiz, a class quiz and a past paper all come back after three days.
  const classQuiz=randomUUID(),hidden=randomUUID(),classAttempt=randomUUID(),hiddenAttempt=randomUUID(),paper=`paper-${randomUUID()}`;
  const content=JSON.stringify([
    {type:'mcq',prompt:'Class one',options:['Right','Wrong'],correct:0,explanation:'CLASS-REASON',option_explanations:{1:'Not this'}},
    {type:'mcq',prompt:'Class skipped',options:['Right','Wrong'],correct:0,explanation:'x'},
    {type:'fill_blank',prompt:'Class blank',expected_answer:'Lagos',explanation:'It is Lagos'},
    {type:'written',prompt:'Class essay',expected_answer:'Long'}]);
  await asOwner(async()=>{
    for(const [id,mode] of [[classQuiz,'after_submit'],[hidden,'never']]) await db.query("insert into private.lecturer_course_quizzes(id,offering_id,created_by,title,questions,opens_at,closes_at,status,settings) values($1,$2,$3,'Week 3 test',$4,now()-interval '9 days',now()+interval '1 day','published',$5)",[id,offering,lecturer,content,JSON.stringify({max_attempts:2,feedback_mode:mode})]);
    for(const [id,q] of [[classAttempt,classQuiz],[hiddenAttempt,hidden]]) await db.query("insert into private.lecturer_course_quiz_attempts(id,quiz_id,user_id,attempt_number,matric_number,display_name_snapshot,department_snapshot,question_order,option_orders,answers,expires_at) values($1,$2,$3,1,'ABC123','S','D','{0,1,2,3}','[[0,1],[0,1],[],[]]',$4,now()+interval '1 hour')",[id,q,student,JSON.stringify({0:1,2:'Abuja',3:{response:'My essay'}})]);
    const document={title:'2024 paper',questions:[{id:'q1',prompt:'Paper one',options:['A','B'],correct:1,solution:{text:'Because B'}},{id:'q2',prompt:'Unconfirmed',options:['A','B'],correct:null},{id:'q3',type:'fill_in_gap',prompt:'Paper gap',acceptedAnswers:['Two'],verified:true}]};
    await db.query("insert into private.past_paper_bank(id,university_id,course_id,draft,published_revision) select $1,university_id,course_id,$3,1 from public.course_offerings where id=$2",[paper,offering,JSON.stringify(document)]);
    await db.query("insert into private.past_paper_versions(paper_id,revision,university_id,course_id,department_ids,document) select $1,1,university_id,course_id,'{}',$3 from public.course_offerings where id=$2",[paper,offering,JSON.stringify(document)]);
  });
  await db.exec('reset role');
  await db.query('update private.lecturer_course_quiz_attempts set submitted_at=now() where id=any($1)',[[classAttempt,hiddenAttempt]]);
  await login(student);
  await assert.rejects(()=>rpc('record_past_paper_answers_v1',[offering,paper,1,'{"q1":0}']),/NOT_FOUND/,'The paper must be opened first');
  await rpc('open_past_paper_v1',[offering,paper]);
  assert.equal((await rpc('record_past_paper_answers_v1',[offering,paper,1,'{"q1":0,"q2":0,"q3":" two "}'])).checked,2);
  let list=await rpc('get_my_mistakes_v1');
  assert.deepEqual(list.waiting.map(i=>i.prompt).sort(),['Class blank','Class one','Paper one','Shared 3']);
  assert.ok(!JSON.stringify(list).includes('REASON'));
  assert.ok(list.topics.some(t=>t.topic==='Week 3 test'&&t.count===2)&&list.topics.some(t=>t.lesson_id===lesson));
  const pass=days=>asOwner(async()=>{await db.query('update private.saved_mistakes set missed_at=missed_at-make_interval(days=>$1),due_at=due_at-make_interval(days=>$1),reviewed_at=reviewed_at-make_interval(days=>$1)',[days]);await db.query('update private.shared_quiz_entries set submitted_at=submitted_at-make_interval(days=>$1)',[days]);});
  await pass(4);
  list=await rpc('get_my_mistakes_v1');
  assert.equal(list.due_count,4);
  const due=name=>list.due.find(i=>i.prompt===name);
  const check=(id,option,text=null,k=randomUUID())=>rpc('check_my_mistake_v1',[id,option,text,k]);
  const c1=due('Class one'),right=c1.options.find(o=>o.body==='Right').id,wrong=c1.options.find(o=>o.body==='Wrong').id;
  await assert.rejects(()=>as(friend,()=>check(c1.question_version_id,right)),/NOT_FOUND/);
  await assert.rejects(()=>check(c1.question_version_id,randomUUID()),/VALIDATION_FAILED/);
  const again=randomUUID(),result=await check(c1.question_version_id,right,null,again);
  assert.equal(result.is_correct,true);assert.equal(result.explanation,'CLASS-REASON');assert.equal(result.option_explanations[wrong],'Not this');
  assert.equal((await check(c1.question_version_id,right,null,again)).due_at,result.due_at);
  const blank=await check(due('Class blank').question_version_id,null,'lagos');
  assert.equal(blank.is_correct,true);assert.equal(blank.correct_text_answer,'Lagos');
  assert.equal((await check(due('Paper one').question_version_id,due('Paper one').options.find(o=>o.body==='A').id)).is_correct,false);
  const sharedQuestion=questions[3];
  assert.equal((await check(sharedQuestion.v,sharedQuestion.options[0])).is_correct,true);
  await pass(8);
  // A class quiz being written again hides its questions.
  await asOwner(()=>db.query("insert into private.lecturer_course_quiz_attempts(quiz_id,user_id,attempt_number,matric_number,display_name_snapshot,department_snapshot,question_order,option_orders,expires_at) values($1,$2,2,'ABC123','S','D','{0,1,2,3}','[[0,1],[0,1],[],[]]',now()+interval '1 hour')",[classQuiz,student]));
  assert.ok(!(await rpc('get_my_mistakes_v1')).due.some(i=>i.prompt.startsWith('Class')));
  // Getting it right in a later sitting clears it.
  await rpc('record_past_paper_answers_v1',[offering,paper,1,'{"q1":1}']);
  assert.ok(!(await rpc('get_my_mistakes_v1')).due.some(i=>i.prompt==='Paper one'));

  // Written assignments.
  const create=(due=later(3))=>rpc('create_written_assignment_v1',[offering,'Essay one','Write 200 words.',due]);
  await assert.rejects(()=>create(),/FORBIDDEN/);
  const {id:assignment}=await as(lecturer,()=>create());
  await assert.rejects(()=>as(lecturer,()=>create(later(-1))),/VALIDATION_FAILED/);
  assert.equal((await rpc('list_my_assignments_v1')).items.find(i=>i.id===assignment).completed,false);
  await assert.rejects(()=>as(outsider,()=>rpc('submit_assignment_work_v1',[assignment,'Mine'])),/NOT_ENROLLED/);
  await assert.rejects(()=>rpc('submit_assignment_work_v1',[assignment,'  ']),/VALIDATION_FAILED/);
  await rpc('submit_assignment_work_v1',[assignment,'Draft']);
  assert.equal((await rpc('submit_assignment_work_v1',[assignment,'Final'])).work.body,'Final');
  await assert.rejects(()=>rpc('list_assignment_work_v1',[assignment]),/FORBIDDEN/);
  await assert.rejects(()=>rpc('reply_assignment_work_v1',[assignment,student,'Nice']),/FORBIDDEN/);
  assert.deepEqual((await as(lecturer,()=>rpc('list_assignment_work_v1',[assignment]))).items.map(i=>i.body),['Final']);
  await as(lecturer,()=>rpc('reply_assignment_work_v1',[assignment,student,'Well argued.']));
  const mineNow=(await rpc('list_light_assignments_v1',[offering])).items.find(i=>i.id===assignment);
  assert.equal(mineNow.work.feedback,'Well argued.');assert.ok(!('work_count' in mineNow));
  assert.equal((await as(friend,()=>rpc('list_light_assignments_v1',[offering]))).items.find(i=>i.id===assignment).work,null);
  await assert.rejects(()=>rpc('submit_assignment_work_v1',[assignment,'Too late']),/INVALID_STATE/);

  // AI limits and usage counts.
  await db.exec('reset role;update private.ai_limits set per_day=2 where kind=\'scan\'');await login(lecturer);
  assert.equal((await rpc('claim_ai_use_v1',['scan'])).used,1);await rpc('claim_ai_use_v1',['scan']);
  await assert.rejects(()=>rpc('claim_ai_use_v1',['scan']),/RATE_LIMITED/);
  await rpc('claim_ai_use_v1',['quiz_generate']);
  await assert.rejects(()=>rpc('claim_ai_use_v1',['anything']),/VALIDATION_FAILED/);
  await as(friend,()=>rpc('claim_ai_use_v1',['scan']));
  await login(student);
  await rpc('record_usage_v1',['{"open_home":2,"Bad Name":4}']);await rpc('record_usage_v1',['{"open_home":1}']);
  await assert.rejects(()=>rpc('admin_usage_v1',[7]),/FORBIDDEN/);
  const usage=await as(admin,()=>rpc('admin_usage_v1',[7]));
  assert.deepEqual(usage.events,[{event:'open_home',people:1,uses:3}]);assert.equal(usage.people,1);

  // Nothing here is readable directly, and deleting an account clears it all.
  for(const table of ['student_items','shared_quizzes','shared_quiz_entries','shared_quiz_answers','saved_mistakes','assignment_work','ai_uses','ai_limits','usage_daily'])
    await assert.rejects(()=>db.query(`select * from private.${table}`),/permission denied/);
  await db.exec('reset role');
  // The email job tables live in migrations this test database skips.
  await db.exec('create table if not exists private.engagement_email_jobs(user_id uuid);create table if not exists private.engagement_email_opt_outs(user_id uuid)');
  await db.query('delete from auth.users where id=$1',[student]);
  for(const table of ['student_items','shared_quiz_entries','shared_quiz_answers','saved_mistakes','assignment_work','usage_daily','past_paper_sessions'])
    assert.equal((await one(`select count(*)::int n from private.${table} where user_id=$1`,[student])).n,0,table);
  assert.equal((await one('select count(*)::int n from private.shared_quizzes')).n,1,'A shared quiz stays for the friends who played it');
  console.log('PASS: saved items, shared quizzes, mistakes from everywhere, written assignments, AI limits, usage counts, privacy and account deletion.');
} finally { await db.close(); }
