begin;

-- A student picks topics, gets one fixed quiz and shares its link. Everyone who opens it answers the same questions.
create table private.shared_quizzes (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  offering_id uuid not null references public.course_offerings(id),
  title text not null check (length(title) between 1 and 120),
  question_version_ids uuid[] not null check (cardinality(question_version_ids) between 3 and 30),
  request_key uuid not null,
  created_at timestamptz not null default now(),
  closes_at timestamptz not null,
  unique (created_by, request_key)
);
create index shared_quizzes_creator on private.shared_quizzes(created_by, created_at desc);
create table private.shared_quiz_entries (
  quiz_id uuid not null references private.shared_quizzes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  score integer not null,
  primary key (quiz_id, user_id)
);
create index shared_quiz_entries_user on private.shared_quiz_entries(user_id, submitted_at desc);
create table private.shared_quiz_answers (
  quiz_id uuid not null,
  user_id uuid not null,
  question_version_id uuid not null references public.question_versions(id),
  option_id uuid references public.question_options(id),
  is_correct boolean not null,
  primary key (quiz_id, user_id, question_version_id),
  foreign key (quiz_id, user_id) references private.shared_quiz_entries(quiz_id, user_id) on delete cascade
);
create index shared_quiz_answers_user on private.shared_quiz_answers(user_id);
alter table private.shared_quizzes enable row level security;
alter table private.shared_quiz_entries enable row level security;
alter table private.shared_quiz_answers enable row level security;
revoke all on private.shared_quizzes, private.shared_quiz_entries, private.shared_quiz_answers from public, anon, authenticated;

create function private.shared_quiz_payload(p_quiz private.shared_quizzes, p_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p_quiz.id, 'title', p_quiz.title, 'course_code', c.code, 'course_title', c.title,
    'question_count', cardinality(p_quiz.question_version_ids),
    'created_by', case when p_quiz.created_by is null then null
      else coalesce(private.public_username(p_quiz.created_by), 'A classmate') end,
    'mine', coalesce(p_quiz.created_by = p_user, false), 'closes_at', p_quiz.closes_at, 'open', p_quiz.closes_at > now(),
    'my_score', me.score, 'submitted', me.user_id is not null,
    -- Answers and reasons only after the student has handed in their own.
    'questions', case when me.user_id is null and p_quiz.closes_at <= now() then '[]'::jsonb else (
      select jsonb_agg(jsonb_build_object(
          'question_version_id', v.id, 'prompt', v.prompt,
          'options', (select jsonb_agg(jsonb_build_object('id', o.id, 'body', o.body) order by md5(o.id::text || p_quiz.id::text))
            from public.question_options o where o.question_version_id = v.id))
        || case when me.user_id is null then '{}'::jsonb else jsonb_build_object(
          'my_option_id', a.option_id, 'correct_option_id', k.correct_option_id, 'explanation', k.explanation)
          || private.practice_correction(v.id) end order by q.n)
      from unnest(p_quiz.question_version_ids) with ordinality q(id, n)
      join public.question_versions v on v.id = q.id
      join private.question_answer_keys k on k.question_version_id = v.id
      left join private.shared_quiz_answers a on a.quiz_id = p_quiz.id and a.user_id = p_user and a.question_version_id = v.id) end,
    'entry_count', (select count(*) from private.shared_quiz_entries e where e.quiz_id = p_quiz.id),
    -- The scores show once you have your own, so nobody is put off before they start.
    'scores', case when me.user_id is null and p_quiz.created_by is distinct from p_user then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('name', s.name, 'avatar_path', s.avatar_path, 'score', s.score, 'is_me', s.is_me) order by s.score desc, s.submitted_at)
      from (select coalesce(private.public_username(e.user_id), 'A classmate') as name, p.avatar_path, e.score, e.submitted_at, e.user_id = p_user as is_me
        from private.shared_quiz_entries e join public.profiles p on p.id = e.user_id and p.deactivated_at is null
        where e.quiz_id = p_quiz.id order by e.score desc, e.submitted_at limit 100) s), '[]'::jsonb) end)
  from public.course_offerings o join public.courses c on c.id = o.course_id
  left join private.shared_quiz_entries me on me.quiz_id = p_quiz.id and me.user_id = p_user
  where o.id = p_quiz.offering_id;
$$;
revoke all on function private.shared_quiz_payload(private.shared_quizzes, uuid) from public, anon, authenticated;

create function public.create_shared_quiz_v1(p_offering_id uuid, p_lesson_ids uuid[], p_question_count integer, p_title text, p_request_key uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.require_user();
  v_offering public.course_offerings;
  v_quiz private.shared_quizzes;
  v_title text := nullif(btrim(p_title), '');
  v_questions uuid[];
begin
  perform private.assert_client_supported();
  perform private.require_request_key(p_request_key);
  v_offering := private.require_offering_enrollment(u, p_offering_id);
  perform pg_advisory_xact_lock(hashtextextended('shared-quiz:' || u, 0));
  select * into v_quiz from private.shared_quizzes where created_by = u and request_key = p_request_key;
  if found then return private.envelope(private.shared_quiz_payload(v_quiz, u), p_request_key); end if;
  if v_title is null or length(v_title) > 120 or p_lesson_ids is null or cardinality(p_lesson_ids) not between 1 and 30
    or p_question_count is null or p_question_count not between 3 and 30 then
    perform private.raise_error('VALIDATION_FAILED', 'Choose at least one topic and 3 to 30 questions.');
  end if;
  if (select count(*) from private.shared_quizzes where created_by = u and created_at > now() - interval '1 day') >= 20 then
    perform private.raise_error('RATE_LIMITED', 'You have made 20 shared quizzes today. Try again tomorrow.');
  end if;
  -- One question from each topic before a second from any.
  select array_agg(x.id) into v_questions from (
    select r.id from (
      select v.id, row_number() over (partition by pool.lesson_id order by random()) as turn
      from private.topic_quiz_pool_v2(u, v_offering.course_id) pool
      join public.question_versions v on v.id = pool.question_version_id and v.answer_format = 'standard'
      where pool.lesson_id = any(p_lesson_ids)
    ) r order by r.turn, random() limit p_question_count
  ) x;
  if coalesce(cardinality(v_questions), 0) < p_question_count then
    perform private.raise_error('VALIDATION_FAILED', format('These topics only have %s questions. Choose fewer, or add a topic.', coalesce(cardinality(v_questions), 0)));
  end if;
  insert into private.shared_quizzes(created_by, offering_id, title, question_version_ids, request_key, closes_at)
  values (u, v_offering.id, v_title, v_questions, p_request_key, now() + interval '7 days') returning * into v_quiz;
  return private.envelope(private.shared_quiz_payload(v_quiz, u), p_request_key);
end $$;

create function public.get_shared_quiz_v1(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_quiz private.shared_quizzes;
begin
  select * into v_quiz from private.shared_quizzes where id = p_id;
  if not found then perform private.raise_error('NOT_FOUND', 'This quiz does not exist any more.'); end if;
  return private.envelope(private.shared_quiz_payload(v_quiz, u));
end $$;

create function public.submit_shared_quiz_v1(p_id uuid, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_quiz private.shared_quizzes;
begin
  perform private.assert_client_supported();
  select * into v_quiz from private.shared_quizzes where id = p_id;
  if not found then perform private.raise_error('NOT_FOUND', 'This quiz does not exist any more.'); end if;
  perform pg_advisory_xact_lock(hashtextextended('shared-quiz:' || p_id || u, 0));
  -- One try each. Sending the same quiz again returns the first result.
  if exists (select 1 from private.shared_quiz_entries where quiz_id = p_id and user_id = u) then
    return private.envelope(private.shared_quiz_payload(v_quiz, u));
  end if;
  if v_quiz.closes_at <= now() then perform private.raise_error('DEADLINE_PASSED', 'This quiz has closed.'); end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or p_answers = '{}'::jsonb or exists (
    select 1 from jsonb_each_text(p_answers) a where not exists (
      select 1 from public.question_options o
      where o.id::text = a.value and o.question_version_id::text = a.key and o.question_version_id = any(v_quiz.question_version_ids))
  ) then perform private.raise_error('VALIDATION_FAILED', 'Answer at least one question.'); end if;
  insert into private.shared_quiz_entries(quiz_id, user_id, score)
  select p_id, u, count(*) from private.question_answer_keys k
  where k.question_version_id = any(v_quiz.question_version_ids) and k.correct_option_id::text = p_answers->>(k.question_version_id::text);
  insert into private.shared_quiz_answers(quiz_id, user_id, question_version_id, option_id, is_correct)
  select p_id, u, k.question_version_id, (p_answers->>(k.question_version_id::text))::uuid,
    k.correct_option_id::text = p_answers->>(k.question_version_id::text)
  from private.question_answer_keys k
  where k.question_version_id = any(v_quiz.question_version_ids) and p_answers ? (k.question_version_id::text);
  return private.envelope(private.shared_quiz_payload(v_quiz, u));
end $$;

-- Quizzes this student made or answered in the last 30 days.
create function public.list_my_shared_quizzes_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'title', x.title, 'course_code', x.code, 'mine', x.mine,
      'open', x.closes_at > now(), 'closes_at', x.closes_at, 'question_count', cardinality(x.question_version_ids),
      'my_score', x.score, 'entry_count', (select count(*) from private.shared_quiz_entries n where n.quiz_id = x.id)) order by x.created_at desc)
    from (select q.*, c.code, coalesce(q.created_by = u, false) as mine, e.score
      from private.shared_quizzes q
      join public.course_offerings o on o.id = q.offering_id join public.courses c on c.id = o.course_id
      left join private.shared_quiz_entries e on e.quiz_id = q.id and e.user_id = u
      where (q.created_by = u or e.user_id is not null) and q.created_at > now() - interval '30 days'
      order by q.created_at desc limit 50) x), '[]'::jsonb)));
end $$;

revoke all on function public.create_shared_quiz_v1(uuid, uuid[], integer, text, uuid), public.get_shared_quiz_v1(uuid),
  public.submit_shared_quiz_v1(uuid, jsonb), public.list_my_shared_quizzes_v1() from public, anon;
grant execute on function public.create_shared_quiz_v1(uuid, uuid[], integer, text, uuid), public.get_shared_quiz_v1(uuid),
  public.submit_shared_quiz_v1(uuid, jsonb), public.list_my_shared_quizzes_v1() to authenticated;

commit;
