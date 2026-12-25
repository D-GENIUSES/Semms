-- Announcements page: who sees which post, and reading them.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir ../helpers/legal-fixtures.inc

create function pg_temp.new_user(p_name text) returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', v, 'authenticated', 'authenticated', v::text || '@test.local',
          jsonb_build_object('display_name', p_name), now(), now());
  return v;
end $$;
create function pg_temp.login(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
end $$;
create function pg_temp.titles() returns text language sql as $$
  select coalesce(string_agg(a->>'title', ',' order by a->>'title'), '') from jsonb_array_elements(public.get_my_announcements_v1()->'announcements') a
  where a->>'title' like 'T-%';
$$;
create function pg_temp.unread() returns bigint language sql as $$
  select count(*) from jsonb_array_elements(public.get_my_announcements_v1()->'announcements') a where a->>'title' like 'T-%' and a->>'read_at' is null;
$$;

create temp table people as select pg_temp.new_user('In Class') inside, pg_temp.new_user('Not In Class') outside, pg_temp.new_user('Dr Test') teacher, pg_temp.new_user('Admin') boss;
insert into public.enrollments (user_id, offering_id) select inside, '20000000-0000-4000-8000-000000000002' from people;
insert into public.user_roles (user_id, role) select inside, 'student' from people on conflict do nothing;
insert into public.user_roles (user_id, role) select outside, 'student' from people on conflict do nothing;
insert into public.user_roles (user_id, role) select boss, 'admin' from people;
insert into private.announcements (author_id, request_key, title, body, audience, audience_id, status, scheduled_at, created_at)
select case when t.title = 'T-lecturer-post' then teacher else boss end, gen_random_uuid(), t.title, 'Body', t.audience, t.audience_id, t.status, t.at, now() + t.age
from people, (values
  ('T-all', 'everyone', null, 'published', null::timestamptz, interval '0'),
  ('T-before', 'everyone', null, 'published', null, interval '-1 day'),
  ('T-class', 'offering', '20000000-0000-4000-8000-000000000002', 'published', null, interval '0'),
  ('T-lecturer-post', 'offering', '20000000-0000-4000-8000-000000000002', 'published', null, interval '0'),
  ('T-later', 'offering', '20000000-0000-4000-8000-000000000002', 'scheduled', now() + interval '1 day', interval '0'),
  ('T-lecturers', 'role', 'lecturer', 'published', null, interval '0'),
  ('T-students', 'role', 'student', 'published', null, interval '0')
) t(title, audience, audience_id, status, at, age);

select pg_temp.login(inside) from people;
select is(pg_temp.titles(), 'T-all,T-class,T-students', 'a student sees posts for everyone, students and their class, but not a lecturer post');
select is(pg_temp.unread(), 3::bigint, 'new posts are unread');
select lives_ok($$select public.mark_my_announcements_read_v1((select id from private.announcements where title = 'T-all'))$$, 'one post can be read');
select is(pg_temp.unread(), 2::bigint, 'only that post is read');
select throws_ok($$select public.mark_my_announcements_read_v1((select id from private.announcements where title = 'T-lecturers'))$$, null, null, 'a post for others cannot be marked');
select lives_ok($$select public.mark_my_announcements_read_v1()$$, 'all posts can be read');
select is(pg_temp.unread(), 0::bigint, 'nothing is left unread');

select pg_temp.login(outside) from people;
select is(pg_temp.titles(), 'T-all,T-students', 'a student outside the class does not see the class post');
select is(pg_temp.unread(), 2::bigint, 'reading is separate for each person');

select ok(not has_function_privilege('anon', 'public.get_my_announcements_v1()', 'execute'), 'visitors cannot read announcements');
select ok(not has_table_privilege('authenticated', 'private.announcement_reads', 'select'), 'the read list is private');
select * from finish();
rollback;
