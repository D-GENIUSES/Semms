import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// Every production migration is applied, so this also proves the patched functions are the current ones.
const { db, admin, student, login, rpc } = await createEditorialTestDatabase();
const one=async(sql,args=[])=>(await db.query(sql,args)).rows[0];
const secret='SECRET-REASON';
const hidden=(value,label)=>{const text=JSON.stringify(value);assert.ok(!text.includes(secret),`${label} leaked a reason`);assert.ok(!text.includes('option_explanations'),`${label} leaked the field`);assert.ok(!text.includes('"correct"'),`${label} leaked the answer`);};
try {
  // Any published offering from the migrations will do; the student is enrolled in it below.
  const {id:offering,course_id:course}=await one("select id,course_id from public.course_offerings where status='published' order by id limit 1");
  await db.exec('set session_replication_role=replica');
  await db.query('insert into public.enrollments(user_id,offering_id) values($1,$2)',[student,offering]);
  await db.query("insert into public.user_roles(user_id,role) values($1,'student') on conflict do nothing",[student]);
  await db.exec('set session_replication_role=origin');

  const options=['Alveoli','Trachea','Bronchi','Larynx'];
  const reasons=Object.fromEntries(options.map((body,index)=>[String(index),`${secret} for ${body}`]));
  const question={prompt:'Where does gas exchange happen?',options,correct:0,explanation:'Thin walls let gases diffuse.',option_explanations:reasons};
  const quiz={title:'Quiz',instructions:'',duration_minutes:10,opens_at:new Date(Date.now()+60_000).toISOString(),closes_at:new Date(Date.now()+3_600_000).toISOString(),max_attempts:1,questions:[question,{...question,prompt:'No reasons here?',option_explanations:undefined}]};

  // Class quiz
  await login(admin);
  const quizId=randomUUID();
  const save=(id,questions)=>rpc('save_lecturer_quiz_v1',[id,offering,0,{...quiz,questions}]);
  for(const bad of [{'4':'x'},{'a':'x'},{'0':5},[],{'0':'x'.repeat(4001)}])
    await assert.rejects(()=>save(randomUUID(),[{...question,option_explanations:bad}]),/VALIDATION_FAILED/);
  const saved=await save(quizId,quiz.questions);
  assert.deepEqual(saved.questions[0].option_explanations,reasons);
  assert.deepEqual(saved.questions[1].option_explanations,{});
  await rpc('publish_lecturer_quiz_v1',[quizId,saved.quiz.revision]);
  await db.exec('reset role');await db.query("update private.lecturer_course_quizzes set opens_at=clock_timestamp()-interval '1 second' where id=$1",[quizId]);
  await login(student);
  hidden(await rpc('get_course_quiz_v1',[quizId]),'Quiz before starting');
  await rpc('start_lecturer_quiz_attempt_v1',[quizId,'MAT2024001']);
  let detail=await rpc('get_course_quiz_v1',[quizId]);
  assert.equal(detail.questions.length,2);hidden(detail,'Running quiz');
  hidden(await rpc('save_lecturer_quiz_answer_v1',[quizId,0,1,detail.attempt.revision]),'Saved quiz answer');
  detail=await rpc('submit_lecturer_quiz_attempt_v1',[quizId,detail.attempt.revision+1]);
  const shown=detail.questions.find(q=>q.prompt===question.prompt);
  assert.equal(shown.options[shown.correct],'Alveoli');
  shown.options.forEach((body,index)=>assert.equal(shown.option_explanations[index],`${secret} for ${body}`,'Reasons follow the shuffled options'));
  assert.deepEqual(detail.questions.find(q=>q!==shown).option_explanations,{});

  // Mixed quizzes keep every option wherever the shuffle puts the question.
  await db.exec('reset role');
  const written={type:'written',prompt:'Explain.',expected_answer:'x'},pair={type:'mcq',prompt:'True?',options:['Yes','No'],correct:1},mixed=[{...question,type:'mcq'},written,pair,written,{...question,type:'mcq',prompt:'Again?'}];
  for(let seed=0;seed<200;seed++) {
    const shuffled=(await one('select private.quiz_student_questions($1,s.question_order,s.option_orders,true) value from private.quiz_build_shuffle($1,$2) s',[JSON.stringify(mixed),`seed-${seed}`])).value;
    for(const q of shuffled.filter(q=>q.type==='mcq')) {
      const source=mixed.find(m=>m.prompt===q.prompt);
      assert.deepEqual([...q.options].sort(),[...source.options].sort());
      assert.equal(q.options[q.correct],source.options[source.correct]);
    }
  }

  // A quiz whose lecturer hides answers never sends the reasons, even after submission.
  await login(admin);
  const hiddenId=randomUUID();
  const hiddenSaved=await rpc('save_lecturer_quiz_v1',[hiddenId,offering,0,{...quiz,feedback_mode:'immediate'}]);
  await rpc('publish_lecturer_quiz_v1',[hiddenId,hiddenSaved.quiz.revision]);
  await db.exec('reset role');await db.query("update private.lecturer_course_quizzes set opens_at=clock_timestamp()-interval '1 second' where id=$1",[hiddenId]);
  await login(student);
  const hiddenAttempt=await rpc('start_lecturer_quiz_attempt_v1',[hiddenId,'MAT2024001']);
  hidden(await rpc('submit_lecturer_quiz_attempt_v1',[hiddenId,hiddenAttempt.attempt.revision]),'Score-only quiz');

  // Challenge
  await login(admin);
  const challengeId=randomUUID();
  const challenge=await rpc('save_course_challenge_v1',[challengeId,offering,0,{title:'Challenge',instructions:'',duration_minutes:10,questions:[question]}]);
  assert.deepEqual(challenge.questions[0].option_explanations,reasons);
  await rpc('publish_course_challenge_v1',[challengeId,challenge.challenge.revision,null]);
  await login(student);
  hidden(await rpc('get_course_challenge_v1',[challengeId,null]),'Challenge before joining');
  let entry=await rpc('join_course_challenge_v1',[challengeId]);hidden(entry,'Joined challenge');
  entry=await rpc('answer_course_challenge_v1',[challengeId,0,1,entry.attempt.revision]);hidden(entry,'Answered challenge');
  hidden(await rpc('submit_course_challenge_v1',[challengeId,entry.attempt.revision]),'Submitted challenge');
  await db.exec('reset role');await db.query("update private.course_challenges set starts_at=clock_timestamp()-interval '20 minutes',ends_at=clock_timestamp()-interval '10 minutes' where id=$1",[challengeId]);
  await login(student);
  assert.deepEqual((await rpc('get_course_challenge_v1',[challengeId,null])).questions[0].option_explanations,reasons);

  // Bank questions carry their reviewed reasons, whatever the browser sends.
  await db.exec('reset role');await db.exec('set session_replication_role=replica');
  const bankQuestion=randomUUID(),version=randomUUID(),ids=options.map(()=>randomUUID());
  await db.query("insert into public.questions(id,course_id,pool,logical_key) values($1,$2,'learning','reason-bank')",[bankQuestion,course]);
  await db.query("insert into public.question_versions(id,question_id,version,prompt,difficulty,usage,status,source_reference,reviewed_by,published_at) values($1,$2,1,'Bank?','beginner',array['practice'],'published','test',$3,now())",[version,bankQuestion,admin]);
  for(const [i,body] of options.entries()) {
    await db.query('insert into public.question_options(id,question_version_id,label,body,position) values($1,$2,$3,$4,$5)',[ids[i],version,'ABCD'[i],body,i+1]);
    await db.query('insert into private.question_option_explanations values($1,$2,$3)',[version,ids[i],`${secret} for ${body}`]);
  }
  await db.query("insert into private.question_answer_keys(question_version_id,correct_option_id,explanation) values($1,$2,'Because.')",[version,ids[0]]);
  await db.exec('set session_replication_role=origin');
  await login(admin);
  const bank=await rpc('save_course_challenge_v1',[randomUUID(),offering,0,{title:'Bank',instructions:'',duration_minutes:10,questions:[{source_version_id:version,prompt:'x',options,correct:1,option_explanations:{0:'Tampered'}}]}]);
  assert.deepEqual(bank.questions[0].option_explanations,reasons);
  await login(student);
  await assert.rejects(()=>db.query("select private.quiz_option_explanations('{}'::jsonb)"),/permission denied/);
  console.log('Option reasons: saving, shuffling, hiding until allowed, and bank copies passed.');
} finally { await db.close(); }
