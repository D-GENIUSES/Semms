import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// The student feed: nothing unchecked reaches other students, and every limit holds in the database.
const { db, admin, login, rpc } = await createEditorialTestDatabase();
const one=async(sql,args=[])=>(await db.query(sql,args)).rows[0];
const owner=async fn=>{await db.exec('reset role');return fn();};
const as=async(uid,name,args=[])=>{await login(uid);return rpc(name,args);};
const refused=(promise,code,words)=>assert.rejects(promise,error=>{assert.equal(error.message,code,`${error.message}: ${error.detail??''}`);if(words)assert.match(error.detail,words);return true;});
let checks=0;const ok=(value,message)=>{assert.ok(value,message);checks++;};
const same=(a,b,message)=>{assert.deepEqual(a,b,message);checks++;};
const no=async(...args)=>{await refused(...args);checks++;};
try {
  const dept=await one("select d.id,d.faculty_id,d.university_id from public.departments d join public.universities u on u.id=d.university_id where u.slug like 'adeleke%' order by d.name limit 1");
  const levels=(await db.query('select id,label from public.levels where university_id=$1 order by sort_order',[dept.university_id])).rows;
  const student=async(name,{level=levels[0].id,role='student'}={})=>owner(async()=>{
    const id=randomUUID();
    await db.query('insert into auth.users(id,email_confirmed_at,email,raw_user_meta_data) values($1,now(),$2,$3)',[id,`${id}@test.invalid`,JSON.stringify({display_name:name,terms_accepted:true,terms_version:'2026-10-19-draft-1',privacy_version:'2026-10-19-draft-1',age_declaration:'adult'})]);
    await db.exec('set session_replication_role=replica');
    await db.query('insert into public.user_roles(user_id,role) values($1,$2) on conflict do nothing',[id,role]);
    if(role!=='student') await db.query("delete from public.user_roles where user_id=$1 and role='student'",[id]);
    const p=await one('select id from public.academic_periods limit 1');
    await db.query('update public.profiles set display_name=$2,university_id=$3,faculty_id=$4,department_id=$5,level_id=$6,academic_period_id=coalesce($7,gen_random_uuid()),semester_id=gen_random_uuid() where id=$1',[id,name,dept.university_id,dept.faculty_id,dept.id,level,p?.id??null]);
    await db.exec('set session_replication_role=origin');
    return id;
  });
  const post=async(uid,body,key=randomUUID())=>as(uid,'create_feed_post_v1',[body,key]);
  const feed=async uid=>(await as(uid,'list_feed_v1')).items;
  const mine=async uid=>as(uid,'get_my_feed_v1');
  // Moves everything a student did back in time, so a test does not wait for tomorrow.
  const age=(uid,days=1)=>owner(()=>db.query('update private.feed_posts set created_at=created_at-make_interval(days=>$2) where author_id=$1',[uid,days]));

  const ada=await student('Ada Obi'),bayo=await student('Bayo Ojo'),chi=await student('Chi Eze'),dayo=await student('Dayo Ade',{level:levels[1].id}),efe=await student('Efe Ovie');
  const lecturer=await student('Dr Lecturer',{role:'lecturer'});

  // The feed starts closed, and an administrator opens it.
  same((await mine(ada)).open,false);await no(as(ada,'list_feed_v1'),'FORBIDDEN');await no(post(ada,'Hello'),'FORBIDDEN');
  const start=await as(admin,'admin_get_feed_settings_v1');same(start.is_open,false);
  await as(admin,'admin_set_feed_settings_v1',[true,'{}','{}',start.words,start.revision]);same((await mine(ada)).open,true);

  // The tables are closed, visitors get nothing, and only students are let in.
  await login(ada);
  for(const table of ['posts','reports','strikes','approvers','settings','blocked_words']) await assert.rejects(()=>db.query(`select * from private.feed_${table}`),/permission denied/);
  await assert.rejects(()=>db.query("select private.can_check_feed($1)",[ada]),/permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(()=>rpc('list_feed_v1'),/permission denied/);
  await assert.rejects(()=>rpc('get_my_feed_v1'),/permission denied/);
  same((await mine(lecturer)).open,false,'the feed is not open to lecturers');
  await no(as(lecturer,'list_feed_v1'),'FORBIDDEN');
  await no(post(lecturer,'Hello'),'FORBIDDEN');
  await no(post(admin,'Hello'),'FORBIDDEN');

  // Text rules.
  const bad={
    phone:['call 08031234567','0803 123 4567','0-8-0-3-1-2-3-4-5-6-7','+234 803 123 4567','2348031234567','O8O3l234567','0️⃣8️⃣0️⃣3️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣','０８０３１２３４５６７','+44 7911 123456','my number is 070.1234.5678'],
    link:['see https://x.y','www.site','chat.whatsapp.com','bit.ly/abc','join t.me/group','site dot com','site . com','me@mail.co','go to wa.me/2','ex\u200Bample.com','mysite.com.ng','scholau[dot]com'],
    word:['you are a FUCKING clown','f u c k you','fuuuuck','sh1t','b!tch','mumu!','you MUMU','olooodo','ashawo','k.y.s','ｆｕｃｋ','fu\u200Bck','kill   yourself','fúck','you a$$'],
  };
  for(const [kind,list] of Object.entries(bad)) for(const text of list) await no(post(ada,text),'VALIDATION_FAILED',{phone:/Phone numbers/,link:/Links and email/,word:/word that is not allowed/}[kind]).catch(e=>{throw new Error(`${kind}: ${text}: ${e.message}`);});
  const good=['The MTH 101 102 103 104 results are out for 2026 2027','ASP.NET class moved. COM 101 is next','Pass the class assignment on assessment, B.Sc/HND students','Bring 2,500 naira for the 10.30 trip','Biology: the penis and vagina diagrams are on page 12. EDU 101 starts 8.00','Session 2026/2027 begins 12-01-2027. Hello!!!','Wow sooooo good, e.g. this one i.e. that'];
  for(const text of good) same(await owner(async()=>(await one('select private.feed_text_problem($1) p',[text])).p),null,text);
  await no(post(ada,'  \n '),'VALIDATION_FAILED');
  await no(post(ada,'a '.repeat(251)),'VALIDATION_FAILED',/500/);
  same((await mine(ada)).posts_left,2,'a blocked try does not use up a post');

  // A new post is seen only by its writer and the people who check.
  const key=randomUUID(),first=await post(ada,'Who has the CSC 101 outline?',key);
  same(first.status,'waiting');
  same((await post(ada,'Who has the CSC 101 outline?',key)).id,first.id,'the same tap twice makes one post');
  same(await feed(bayo),[]);same(await feed(ada),[]);
  ok(!JSON.stringify(await mine(bayo)).includes('outline'));
  await no(as(bayo,'report_feed_post_v1',[first.id,'rude']),'NOT_FOUND');
  same((await mine(ada)).mine[0].status,'waiting');
  for(const [name,args] of [['list_feed_waiting_v1',[]],['check_feed_post_v1',[first.id,'approve',null]],['admin_list_feed_reported_v1',[]],['admin_get_feed_counts_v1',[]],['admin_decide_feed_post_v1',[first.id,true,null,false]],['admin_get_feed_settings_v1',[]],['admin_set_feed_approver_v1',[ada,true]],['admin_cancel_feed_strike_v1',[randomUUID()]],['admin_set_feed_settings_v1',[true,'{}','{}','{}',2]]])
    await no(as(ada,name,args),'FORBIDDEN');

  // Two posts a day, whatever happens to them.
  const second=await post(ada,'Study group in the library at 4');
  await no(post(ada,'Third one'),'RATE_LIMITED',/tomorrow/);
  await as(ada,'delete_my_feed_post_v1',[second.id]);
  same((await owner(()=>one('select body,status from private.feed_posts where id=$1',[second.id]))),{body:null,status:'deleted'});
  await no(post(ada,'Third one'),'RATE_LIMITED');
  await no(as(bayo,'delete_my_feed_post_v1',[first.id]),'NOT_FOUND');

  // An administrator chooses an approver. Approvers check other people's posts, never their own, and cannot decide reports.
  await as(admin,'admin_set_feed_approver_v1',[bayo,true]);
  await no(as(admin,'admin_set_feed_approver_v1',[lecturer,true]),'VALIDATION_FAILED');
  same((await mine(bayo)).waiting,1);
  const waiting=await as(bayo,'list_feed_waiting_v1');
  same(waiting.items.map(i=>[i.name,i.level,i.strikes]),[['Ada Obi',levels[0].label,null]]);
  const own=await post(bayo,'My own post');
  same((await as(bayo,'list_feed_waiting_v1')).total,1);
  await no(as(bayo,'check_feed_post_v1',[own.id,'approve',null]),'NOT_FOUND');
  await no(as(bayo,'check_feed_post_v1',[first.id,'refuse',null]),'VALIDATION_FAILED');
  await no(as(bayo,'check_feed_post_v1',[first.id,'refuse','because']),'VALIDATION_FAILED');
  await no(as(bayo,'check_feed_post_v1',[first.id,null,null]),'VALIDATION_FAILED');
  same((await as(bayo,'check_feed_post_v1',[first.id,'approve',null])).status,'live');
  await as(bayo,'check_feed_post_v1',[first.id,'approve',null]);
  await no(as(admin,'check_feed_post_v1',[first.id,'refuse','rude']),'INVALID_STATE');
  const shown=await feed(chi);
  same(shown.map(i=>[i.name,i.level,i.body,i.mine,i.reported]),[['Ada Obi',levels[0].label,'Who has the CSC 101 outline?',false,false]]);
  ok(!/decided|status|report_count|email/.test(JSON.stringify(shown)));
  same([shown[0].strikes,(await feed(admin))[0].strikes],[null,0],'only administrators see strikes');
  await no(as(bayo,'admin_list_feed_reported_v1'),'FORBIDDEN');
  await no(as(bayo,'admin_decide_feed_post_v1',[first.id,false,'rude',true]),'FORBIDDEN');
  await as(admin,'check_feed_post_v1',[own.id,'refuse','off_topic']);
  same((await mine(bayo)).mine[0].reason,'off_topic');
  same((await feed(chi)).length,1);

  // Three different students hide a post. One student counts once, and the writer cannot report.
  await no(as(ada,'report_feed_post_v1',[first.id,'rude']),'VALIDATION_FAILED');
  await no(as(chi,'report_feed_post_v1',[first.id,'boring']),'VALIDATION_FAILED');
  await as(chi,'report_feed_post_v1',[first.id,'rude']);await as(chi,'report_feed_post_v1',[first.id,'rude']);
  await as(dayo,'report_feed_post_v1',[first.id,'rude']);
  same((await feed(efe)).length,1);same((await feed(chi))[0].reported,true);
  await as(efe,'report_feed_post_v1',[first.id,'advert']);
  same(await feed(chi),[]);
  await no(as(ada,'delete_my_feed_post_v1',[first.id]),'INVALID_STATE');
  await no(as(bayo,'check_feed_post_v1',[first.id,'approve',null]),'INVALID_STATE');
  const reported=await as(admin,'admin_list_feed_reported_v1'),counts=await as(admin,'admin_get_feed_counts_v1');
  same([counts.waiting,counts.reported],[0,1]);
  same(reported.items.map(i=>i.reports),[{rude:2,advert:1}]);
  ok(!JSON.stringify(reported).includes(chi),'who reported is not shown');
  // Kept: back in the feed, and it takes three new reports to hide it again.
  await no(as(admin,'admin_decide_feed_post_v1',[first.id,true,null,true]),'VALIDATION_FAILED');
  await as(admin,'admin_decide_feed_post_v1',[first.id,true,null,false]);
  same((await feed(chi)).length,1);
  const fay=await student('Fay Udo');
  await as(fay,'report_feed_post_v1',[first.id,'rude']);
  same((await feed(chi)).length,1);
  // Deleting a reported post does not dodge the check.
  same((await as(ada,'delete_my_feed_post_v1',[first.id])).status,'hidden');
  same(await feed(chi),[]);

  // Strikes: a warning, then a week, then no more posting.
  await as(admin,'admin_decide_feed_post_v1',[first.id,false,'rude',true]);
  await as(admin,'admin_decide_feed_post_v1',[first.id,false,'rude',true]);
  let state=await mine(ada);
  same([state.strikes,state.stopped,state.paused_until,state.mine[0].status,state.mine[0].strike],[1,false,null,'removed',true]);
  await age(ada);
  const strike=async()=>{const p=await post(ada,'Something rude in new words');await as(admin,'admin_decide_feed_post_v1',[p.id,false,'rude',true]);};
  await strike();
  state=await mine(ada);
  same(state.strikes,2);
  ok(Math.abs(new Date(state.paused_until)-Date.now()-7*864e5)<60000,'a week without posting');
  await no(post(ada,'Hello again'),'FORBIDDEN',/post again on/);
  await owner(()=>db.query("update private.feed_strikes set created_at=created_at-interval '8 days' where user_id=$1",[ada]));
  await age(ada);
  await strike();
  same([(await mine(ada)).stopped,(await mine(ada)).paused_until],[true,null]);
  await no(post(ada,'Hello'),'FORBIDDEN',/no longer post/);
  await feed(ada);
  const settings=await as(admin,'admin_get_feed_settings_v1');
  same(settings.strikes.length,3);
  await as(admin,'admin_cancel_feed_strike_v1',[settings.strikes[0].id]);
  same((await mine(ada)).stopped,false);

  // Five good posts earn posting without waiting. A strike or a new name takes it away.
  for(let n=0;n<5;n++){const p=await post(chi,`Useful note ${n}`);same(p.status,'waiting');await as(bayo,'check_feed_post_v1',[p.id,'approve',null]);await age(chi);}
  same((await mine(chi)).good_posts,5);
  const auto=await post(chi,'Straight away');
  same(auto.status,'live');same((await feed(dayo))[0].body,'Straight away');
  await no(post(chi,'call 08031234567'),'VALIDATION_FAILED');
  same((await mine(chi)).good_posts,5,'a post nobody checked does not count');
  await age(chi);
  await owner(()=>db.query("update public.profiles set display_name='Funny Name' where id=$1",[chi]));
  same((await post(chi,'Under a new name')).status,'waiting');
  same((await feed(dayo))[0].name,'Chi Eze','a change of name does not change posts already checked');
  await age(chi);
  await owner(()=>db.query("update public.profiles set display_name='Mumu Eze' where id=$1",[chi]));
  await no(post(chi,'Under a rude name'),'VALIDATION_FAILED',/real name/);
  await owner(()=>db.query("update public.profiles set display_name='Chi Eze' where id=$1",[chi]));
  await as(admin,'admin_decide_feed_post_v1',[auto.id,false,'off_topic',true]);
  same((await mine(chi)).good_posts,0);
  same((await post(chi,'After a strike')).status,'waiting');

  // An approver with a strike stops checking. So does one whose access is taken away.
  await age(bayo);
  const rude=await post(bayo,'A post from the approver');
  await as(admin,'admin_decide_feed_post_v1',[rude.id,false,'rude',true]);
  await no(as(bayo,'list_feed_waiting_v1'),'FORBIDDEN');
  await as(admin,'admin_set_feed_approver_v1',[dayo,true]);
  const doubtful=await post(efe,'Not sure about this one');
  await as(dayo,'check_feed_post_v1',[doubtful.id,'pass',null]);
  same((await feed(fay)).some(i=>i.id===doubtful.id),false);
  same((await as(admin,'admin_list_feed_reported_v1')).items.find(i=>i.id===doubtful.id).passed_by,'Dayo Ade');
  await as(admin,'admin_set_feed_approver_v1',[dayo,false]);
  await no(as(dayo,'list_feed_waiting_v1'),'FORBIDDEN');

  // Blocked people do not see each other's posts. Pages do not repeat or skip.
  const [low,high]=[efe,chi].sort();
  await owner(()=>db.query("insert into public.friendships(user_low,user_high,actor_id,state) values($1,$2,$1,'blocked')",[low,high]));
  ok(!(await feed(efe)).some(i=>i.author_id===chi));ok((await feed(fay)).some(i=>i.author_id===chi));
  await owner(()=>db.query("insert into private.feed_posts(author_id,author_name,author_level,university_id,body,status,request_key,live_at) select $1,'Fay Udo','100 Level',$2,'Page '||n,'live',gen_random_uuid(),now()-interval '40 days' from generate_series(1,45) n",[fay,dept.university_id]));
  const seen=[];let page=await as(dayo,'list_feed_v1');
  for(;;){seen.push(...page.items.map(i=>i.id));if(!page.more)break;const last=page.items.at(-1);page=await as(dayo,'list_feed_v1',[last.at,last.id]);}
  same(new Set(seen).size,seen.length);same(seen.length,50);

  // An administrator can limit the feed to a level or close it.
  let s=await as(admin,'admin_get_feed_settings_v1');
  const save=(open,faculties,ids,words=s.words)=>as(admin,'admin_set_feed_settings_v1',[open,`{${faculties}}`,`{${ids}}`,words,s.revision]);
  const before=s;
  s=await save(true,[],[levels[1].id]);
  await no(as(admin,'admin_set_feed_settings_v1',[true,'{}','{}',before.words,before.revision]),'STALE_REVISION');
  await no(save(true,[randomUUID()],[]),'VALIDATION_FAILED');
  same([(await mine(efe)).open,(await mine(dayo)).open],[false,true]);
  await no(as(efe,'list_feed_v1'),'FORBIDDEN');await no(post(efe,'Hi'),'FORBIDDEN');
  s=await save(false,[],[]);
  await no(as(dayo,'list_feed_v1'),'FORBIDDEN');ok((await feed(admin)).length);
  s=await save(true,[dept.faculty_id],[],[...s.words,' Rubbish* ']);
  await no(post(fay,'this is rubbishy'),'VALIDATION_FAILED',/word that is not allowed/);
  await no(save(true,[],[],["bad'word"]),'VALIDATION_FAILED');

  // A frozen account's posts leave the feed.
  await owner(async()=>{await db.exec('set session_replication_role=replica');await db.query('update public.profiles set deactivated_at=now() where id=$1',[fay]);await db.exec('set session_replication_role=origin');});
  ok(!(await feed(dayo)).some(i=>i.author_id===fay));
  await no(as(fay,'list_feed_v1'),'FORBIDDEN');

  // Deleting an account takes its posts, reports and strikes with it, and leaves other people's.
  // The test database leaves out the email job tables, which the account clean-up also empties.
  await owner(async()=>{for(const table of ['engagement_email_jobs','engagement_email_opt_outs']) await db.exec(`create table if not exists private.${table}(user_id uuid)`);});
  await owner(()=>db.query('delete from auth.users where id=$1',[bayo]));
  const left=await owner(()=>one("select (select count(*)::int from private.feed_posts where author_id=$1) p,(select count(*)::int from private.feed_strikes where user_id=$1) s,(select count(*)::int from private.feed_posts where author_id=$2) c",[bayo,chi]));
  same([left.p,left.s],[0,0]);ok(left.c>0);
  console.log(`PASS: student feed, ${checks} checks.`);
} finally { await db.close(); }
