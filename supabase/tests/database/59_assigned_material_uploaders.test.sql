-- Assigned uploaders: per-course permission, receipts, limits, administrator-only decisions.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir ../helpers/legal-fixtures.inc

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',uid::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
end $$;
create function pg_temp.receipt(ch text) returns void language sql as $$
  insert into private.student_material_upload_receipts(student_id,offering_id,sha256,object_key,mime_type,bytes)
  values(current_setting('u.student')::uuid,current_setting('u.offering')::uuid,repeat(ch,64),
    'course-materials/'||repeat(ch,64)||'.pdf','application/pdf',100);
$$;
create function pg_temp.submit(ch text, topic uuid, new_topic text) returns jsonb language sql as $$
  select public.submit_assigned_material_v1(current_setting('u.offering')::uuid,'notes-'||ch||'.pdf',repeat(ch,64),
    'course-materials/'||repeat(ch,64)||'.pdf','application/pdf',100,'',topic,new_topic);
$$;
create function pg_temp.assign(ids uuid[], expected uuid[], k uuid default gen_random_uuid()) returns jsonb language sql as $$
  select public.admin_set_material_uploader_v1(current_setting('u.student')::uuid,ids,expected,k);
$$;
grant execute on all functions in schema pg_temp to authenticated;

select set_config('u.student','90000000-0000-4000-8000-000000000001',true);
select set_config('u.admin','90000000-0000-4000-8000-000000000002',true);
select set_config('u.offering','20000000-0000-4000-8000-000000000002',true);
select set_config('u.other',gen_random_uuid()::text,true);
select set_config('u.lecturer',gen_random_uuid()::text,true);
select set_config('u.key',gen_random_uuid()::text,true);
insert into auth.users(id,email,raw_user_meta_data) values
 (current_setting('u.other')::uuid,current_setting('u.other')||'@release.test','{"display_name":"Classmate"}'),
 (current_setting('u.lecturer')::uuid,current_setting('u.lecturer')||'@release.test','{"display_name":"Course lecturer"}');
insert into public.enrollments(user_id,offering_id) values
 (current_setting('u.other')::uuid,current_setting('u.offering')::uuid) on conflict do nothing;
insert into private.admin_created_accounts select (jsonb_populate_record(null::private.admin_created_accounts,
 jsonb_build_object('user_id',current_setting('u.lecturer'),'role','lecturer','finalized',true,
 'created_by',current_setting('u.admin'),'request_key',gen_random_uuid(),'creation_transaction',txid_current(),'created_at',now()))).*;
insert into public.user_roles(user_id,role) values(current_setting('u.lecturer')::uuid,'lecturer');
insert into public.lecturer_course_assignments(user_id,offering_id,assigned_by)
 values(current_setting('u.lecturer')::uuid,current_setting('u.offering')::uuid,current_setting('u.admin')::uuid);
select set_config('u.module',(select m.id::text from public.modules m join public.course_offerings o on o.course_id=m.course_id
 where o.id=current_setting('u.offering')::uuid order by m.position limit 1),true);

select ok(private.can_manage_ingestion_for_offering(current_setting('u.lecturer')::uuid,current_setting('u.offering')::uuid),
 'fixture lecturer keeps the existing staff upload permission');
select ok((select relrowsecurity from pg_class where oid='private.material_uploader_assignments'::regclass),
 'assignments have row level security');

-- Nobody but an administrator can grant access.
select pg_temp.login(current_setting('u.student')::uuid);
set local role authenticated;
select throws_ok($$select * from private.material_uploader_assignments$$,'42501',null,'the table is closed to the browser');
select throws_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],'{}')$$,
 'PT403','FORBIDDEN','a student cannot give themselves access');
select throws_ok($$select public.admin_get_material_uploader_v1(current_setting('u.student')::uuid)$$,
 'PT403','FORBIDDEN','a student cannot read uploader settings');
select throws_ok($$select public.admin_list_material_uploaders_v1()$$,'PT403','FORBIDDEN','a student cannot list uploaders');
select is(public.get_my_material_upload_access_v1(current_setting('u.offering')::uuid)->>'allowed','false',
 'an ordinary enrolled student has no upload access');
select throws_ok($$select pg_temp.submit('a',current_setting('u.module')::uuid,null)$$,
 'PT403','FORBIDDEN','an ordinary student cannot submit');
reset role;
select pg_temp.login(current_setting('u.lecturer')::uuid);
set local role authenticated;
select throws_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],'{}')$$,
 'PT403','FORBIDDEN','a lecturer cannot give access');
reset role;

-- Administrator assigns one course.
select pg_temp.login(current_setting('u.admin')::uuid);
set local role authenticated;
select throws_ok($$select pg_temp.assign(array[gen_random_uuid()],'{}')$$,'PT422','VALIDATION_FAILED',
 'only courses the account is taking can be chosen');
select throws_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],array[gen_random_uuid()])$$,
 'PT409','STALE_REVISION','a stale screen cannot overwrite newer choices');
select lives_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],'{}',current_setting('u.key')::uuid)$$,
 'an administrator gives access');
select lives_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],'{}',current_setting('u.key')::uuid)$$,
 'a repeated request is safe');
select is((select count(*)::int from jsonb_array_elements(public.admin_get_material_uploader_v1(
 current_setting('u.student')::uuid)->'courses') c where (c->>'assigned')::boolean),1,'exactly one course is assigned');
select is(jsonb_array_length(public.admin_list_material_uploaders_v1()->'items'),1,'the uploader is listed');
reset role;
select is((select count(*)::int from private.audit_log where action='set_material_uploader'
 and entity_id=current_setting('u.student')::uuid),1,'the change is logged once');
select is((select count(*)::int from public.user_roles where user_id=current_setting('u.student')::uuid and role<>'student'),0,
 'no app role is added');

-- Receipts come only from the upload server and only for assigned accounts.
set local role service_role;
select lives_ok($$select public.register_student_material_upload_v1(current_setting('u.student')::uuid,
 current_setting('u.offering')::uuid,repeat('a',64),'course-materials/'||repeat('a',64)||'.pdf','application/pdf',100)$$,
 'the server issues a receipt for an assigned account');
select throws_ok($$select public.register_student_material_upload_v1(current_setting('u.other')::uuid,
 current_setting('u.offering')::uuid,repeat('a',64),'course-materials/'||repeat('a',64)||'.pdf','application/pdf',100)$$,
 'PT403','FORBIDDEN','a classmate gets no receipt');
reset role;

select pg_temp.login(current_setting('u.student')::uuid);
set local role authenticated;
select is(public.get_my_material_upload_access_v1(current_setting('u.offering')::uuid)->>'allowed','true','access is visible to the account');
select throws_ok($$select pg_temp.submit('b',current_setting('u.module')::uuid,null)$$,
 'PT403','FORBIDDEN','a file that was never uploaded cannot be claimed');
select throws_ok($$select pg_temp.submit('a',null,null)$$,'PT422','VALIDATION_FAILED','a topic is required');
select throws_ok($$select pg_temp.submit('a',gen_random_uuid(),null)$$,'PT422','VALIDATION_FAILED','the topic must be in this course');
select is(pg_temp.submit('a',current_setting('u.module')::uuid,null)->>'status','pending','a real upload waits for approval');
select throws_ok($$select pg_temp.submit('a',current_setting('u.module')::uuid,null)$$,
 'PT403','FORBIDDEN','a receipt works once');
reset role;
select is((select count(*)::int from private.material_ingestion_jobs where sha256=repeat('a',64)),0,'nothing is processed before approval');
select pg_temp.receipt('a');
set local role authenticated;
select throws_ok($$select pg_temp.submit('a',current_setting('u.module')::uuid,null)$$,
 'PT409','INVALID_STATE','the same file is not queued twice for a course');
reset role;
select pg_temp.receipt(x) from unnest(array['b','c','d','e','f']) x;
set local role authenticated;
select lives_ok($$select pg_temp.submit('b',null,'Data structures'),pg_temp.submit('c',null,'Sorting'),
 pg_temp.submit('d',current_setting('u.module')::uuid,null),pg_temp.submit('e',current_setting('u.module')::uuid,null)$$,
 'up to five files can wait');
select throws_ok($$select pg_temp.submit('f',current_setting('u.module')::uuid,null)$$,
 'PT422','VALIDATION_FAILED','a sixth waiting file is refused');
select is(jsonb_array_length(public.list_student_materials_v1(current_setting('u.offering')::uuid)->'items'),5,'the account sees its files');
select ok(not (public.list_student_materials_v1()->'items'->0 ? 'job_error'),'processing details stay with administrators');
reset role;
select set_config('u.'||left(sha256,1),id::text,true) from private.student_material_submissions
 where student_id=current_setting('u.student')::uuid;

-- Decisions belong to administrators.
select pg_temp.login(current_setting('u.other')::uuid);
set local role authenticated;
select is(jsonb_array_length(public.list_student_materials_v1()->'items'),0,'a classmate sees nothing');
select throws_ok($$select public.get_student_material_source_v1(current_setting('u.a')::uuid)$$,'PT403','FORBIDDEN','a classmate cannot open the file');
reset role;
select pg_temp.login(current_setting('u.lecturer')::uuid);
set local role authenticated;
select throws_ok($$select public.review_student_material_v1(current_setting('u.a')::uuid,'approved','')$$,
 'PT403','FORBIDDEN','a lecturer cannot approve');
reset role;
select pg_temp.login(current_setting('u.student')::uuid);
set local role authenticated;
select throws_ok($$select public.review_student_material_v1(current_setting('u.a')::uuid,'approved','')$$,
 'PT403','FORBIDDEN','the uploader cannot approve');
reset role;
select pg_temp.login(current_setting('u.admin')::uuid);
set local role authenticated;
select lives_ok($$select public.review_student_material_v1(current_setting('u.a')::uuid,'approved',''),
 public.review_student_material_v1(current_setting('u.b')::uuid,'approved',''),
 public.review_student_material_v1(current_setting('u.c')::uuid,'approved',''),
 public.review_student_material_v1(current_setting('u.d')::uuid,'rejected','Wrong course')$$,'an administrator decides');
select throws_ok($$select public.review_student_material_v1(current_setting('u.d')::uuid,'approved','')$$,
 'PT409','INVALID_STATE','a decision is final');
reset role;
select is((select module_id::text from private.material_ingestion_jobs where sha256=repeat('a',64)),current_setting('u.module'),
 'an approved file goes to its topic');
select is((select count(distinct module_position)::int from private.material_ingestion_jobs where sha256 in (repeat('b',64),repeat('c',64))),2,
 'two new topics never share a position');
select ok((select min(module_position) from private.material_ingestion_jobs where sha256 in (repeat('b',64),repeat('c',64))) >
 (select max(m.position) from public.modules m join public.course_offerings o on o.course_id=m.course_id
  where o.id=current_setting('u.offering')::uuid),'new topics never overwrite an existing topic');
select is((select count(*)::int from private.material_ingestion_jobs where sha256=repeat('d',64)),0,'a rejected file is never processed');

-- Access ends when an administrator removes it, and when the student leaves the course.
select pg_temp.login(current_setting('u.admin')::uuid);
set local role authenticated;
select lives_ok($$select pg_temp.assign('{}',array[current_setting('u.offering')::uuid])$$,'an administrator removes access');
reset role;
select ok(not private.is_material_uploader(current_setting('u.student')::uuid,current_setting('u.offering')::uuid),'removed access stops at once');
set local role authenticated;
select lives_ok($$select pg_temp.assign(array[current_setting('u.offering')::uuid],'{}')$$,'access can be given again');
reset role;
update public.enrollments set ended_at=now() where user_id=current_setting('u.student')::uuid and offering_id=current_setting('u.offering')::uuid;
select ok(not private.is_material_uploader(current_setting('u.student')::uuid,current_setting('u.offering')::uuid),'leaving the course ends access');
update public.enrollments set ended_at=null where user_id=current_setting('u.student')::uuid and offering_id=current_setting('u.offering')::uuid;
select ok(not private.is_material_uploader(current_setting('u.student')::uuid,current_setting('u.offering')::uuid),'joining again does not restore it');

select * from finish();
rollback;
