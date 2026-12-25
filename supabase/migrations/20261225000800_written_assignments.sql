begin;

-- Assignments can now ask for written work that the student hands in on Senns. No scores, only a reply from the lecturer.
alter table private.light_course_assignments add column instructions text not null default '' check (length(instructions) <= 8000);
do $$ declare v_name text; begin
  select conname into strict v_name from pg_constraint
  where conrelid = 'private.light_course_assignments'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%lesson_id IS NULL%';
  execute format('alter table private.light_course_assignments drop constraint %I', v_name);
end $$;
alter table private.light_course_assignments add constraint light_course_assignments_target check (
  num_nonnulls(lesson_id, assessment_version_id) = 1
  or (num_nonnulls(lesson_id, assessment_version_id) = 0 and length(btrim(instructions)) > 0));

create table private.assignment_work (
  assignment_id uuid not null references private.light_course_assignments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 30000),
  submitted_at timestamptz not null default now(),
  feedback text check (length(feedback) <= 4000),
  feedback_at timestamptz,
  primary key (assignment_id, user_id)
);
create index assignment_work_user on private.assignment_work(user_id);
alter table private.assignment_work enable row level security;
revoke all on private.assignment_work from public, anon, authenticated;

create function private.assignment_json(a private.light_course_assignments, p_user uuid, p_teacher boolean) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'title', a.title, 'offering_id', a.offering_id,
    'kind', case when a.lesson_id is not null then 'lesson' when a.assessment_version_id is not null then 'practice' else 'written' end,
    'target_id', coalesce(a.lesson_id, a.assessment_version_id), 'instructions', a.instructions, 'due_at', a.due_at, 'status', a.status,
    'completed', case
      when a.lesson_id is not null then exists (select 1 from public.lesson_progress lp
        where lp.lesson_id = a.lesson_id and lp.user_id = p_user and lp.state = 'completed')
      when a.assessment_version_id is not null then exists (select 1 from public.assessment_attempts at
        where at.user_id = p_user and at.offering_id = a.offering_id and at.assessment_version_id = a.assessment_version_id and at.status = 'submitted')
      else exists (select 1 from private.assignment_work w where w.assignment_id = a.id and w.user_id = p_user) end,
    'work', (select jsonb_build_object('body', w.body, 'submitted_at', w.submitted_at, 'feedback', w.feedback, 'feedback_at', w.feedback_at)
      from private.assignment_work w where w.assignment_id = a.id and w.user_id = p_user))
    || case when p_teacher then jsonb_build_object('work_count', (select count(*) from private.assignment_work w where w.assignment_id = a.id)) else '{}'::jsonb end;
$$;
revoke all on function private.assignment_json(private.light_course_assignments, uuid, boolean) from public, anon, authenticated;

create or replace function public.list_light_assignments_v1(p_offering_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_teacher boolean;
begin
  v_teacher := private.challenge_teacher(p_offering_id, u);
  if not v_teacher then perform private.require_offering_enrollment(u, p_offering_id); end if;
  return private.envelope(jsonb_build_object('teacher', v_teacher, 'items', coalesce((
    select jsonb_agg(private.assignment_json(a, u, v_teacher) order by a.due_at, a.created_at)
    from private.light_course_assignments a
    where a.offering_id = p_offering_id and (v_teacher or a.status = 'active')), '[]'::jsonb)));
end $$;

-- Every course at once, for the Assignments page on Study.
create function public.list_my_assignments_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(private.assignment_json(a, u, false) || jsonb_build_object('course_code', c.code) order by a.due_at, a.created_at)
    from public.enrollments e
    join public.course_offerings o on o.id = e.offering_id and o.status = 'published'
    join public.courses c on c.id = o.course_id
    join private.light_course_assignments a on a.offering_id = o.id and a.status = 'active'
    where e.user_id = u and e.ended_at is null and a.due_at > now() - interval '120 days'), '[]'::jsonb)));
end $$;

create function public.create_written_assignment_v1(p_offering_id uuid, p_title text, p_instructions text, p_due_at timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_id uuid;
begin
  if not private.challenge_teacher(p_offering_id, u) then perform private.raise_error('FORBIDDEN'); end if;
  if not exists (select 1 from public.course_offerings where id = p_offering_id and status = 'published') then perform private.raise_error('NOT_FOUND'); end if;
  if coalesce(length(btrim(p_title)), 0) not between 1 and 160 or coalesce(length(btrim(p_instructions)), 0) not between 1 and 8000
    or p_due_at is null or p_due_at < now() or p_due_at > now() + interval '180 days' then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if (select count(*) from private.light_course_assignments where offering_id = p_offering_id and status = 'active' and due_at > now()) >= 30 then
    perform private.raise_error('VALIDATION_FAILED', 'Too many active assignments.');
  end if;
  insert into private.light_course_assignments(offering_id, created_by, title, instructions, due_at)
  values (p_offering_id, u, btrim(p_title), btrim(p_instructions), p_due_at) returning id into v_id;
  return private.envelope(jsonb_build_object('id', v_id, 'status', 'active'));
end $$;

create function public.submit_assignment_work_v1(p_assignment_id uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); a private.light_course_assignments;
begin
  select * into a from private.light_course_assignments where id = p_assignment_id for share;
  if not found or a.status <> 'active' or num_nonnulls(a.lesson_id, a.assessment_version_id) > 0 then perform private.raise_error('NOT_FOUND'); end if;
  perform private.require_offering_enrollment(u, a.offering_id);
  if a.due_at < now() then perform private.raise_error('DEADLINE_PASSED', 'The due date has passed. Speak to your lecturer.'); end if;
  if coalesce(length(btrim(p_body)), 0) not between 1 and 30000 then
    perform private.raise_error('VALIDATION_FAILED', 'Write your answer first. The most it can hold is 30,000 characters.');
  end if;
  insert into private.assignment_work as w (assignment_id, user_id, body) values (p_assignment_id, u, btrim(p_body))
  on conflict (assignment_id, user_id) do update set body = excluded.body, submitted_at = now() where w.feedback_at is null;
  if not found then perform private.raise_error('INVALID_STATE', 'Your lecturer has already replied to this work.'); end if;
  return private.envelope(private.assignment_json(a, u, false));
end $$;

create function public.list_assignment_work_v1(p_assignment_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); a private.light_course_assignments;
begin
  select * into a from private.light_course_assignments where id = p_assignment_id;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if not private.challenge_teacher(a.offering_id, u) then perform private.raise_error('FORBIDDEN'); end if;
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('student_id', w.user_id, 'student_name', coalesce(p.display_name, 'Student'), 'matric_number', p.matric_number,
      'body', w.body, 'submitted_at', w.submitted_at, 'feedback', w.feedback, 'feedback_at', w.feedback_at) order by w.submitted_at)
    from private.assignment_work w join public.profiles p on p.id = w.user_id where w.assignment_id = p_assignment_id), '[]'::jsonb)));
end $$;

create function public.reply_assignment_work_v1(p_assignment_id uuid, p_student_id uuid, p_feedback text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_offering uuid;
begin
  select offering_id into v_offering from private.light_course_assignments where id = p_assignment_id;
  if v_offering is null then perform private.raise_error('NOT_FOUND'); end if;
  if not private.challenge_teacher(v_offering, u) then perform private.raise_error('FORBIDDEN'); end if;
  if coalesce(length(btrim(p_feedback)), 0) not between 1 and 4000 then perform private.raise_error('VALIDATION_FAILED', 'Write a reply first.'); end if;
  update private.assignment_work set feedback = btrim(p_feedback), feedback_at = now() where assignment_id = p_assignment_id and user_id = p_student_id;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  return private.envelope(jsonb_build_object('saved', true));
end $$;

revoke all on function public.list_my_assignments_v1(), public.create_written_assignment_v1(uuid, text, text, timestamptz),
  public.submit_assignment_work_v1(uuid, text), public.list_assignment_work_v1(uuid), public.reply_assignment_work_v1(uuid, uuid, text) from public, anon;
grant execute on function public.list_my_assignments_v1(), public.create_written_assignment_v1(uuid, text, text, timestamptz),
  public.submit_assignment_work_v1(uuid, text), public.list_assignment_work_v1(uuid), public.reply_assignment_work_v1(uuid, uuid, text) to authenticated;

commit;
