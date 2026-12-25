begin;

-- My mistakes now also collects wrong answers from battles, shared quizzes, class quizzes and past papers.
-- Battles and shared quizzes use bank questions. Class quizzes and past papers keep theirs in documents, so the
-- missed question is copied here, only once the student is allowed to see its answer.
create table private.saved_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (source in ('class_quiz', 'past_paper')),
  -- The quiz or paper, and the question inside it.
  source_id text not null,
  source_question text not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  topic text not null,
  -- prompt, answer_format, options [{id, body}], correct_option_id, accepted_answers, explanation, option_explanations
  question jsonb not null,
  missed_at timestamptz not null,
  stage smallint not null default 0 check (stage between 0 and 2),
  due_at timestamptz,
  reviewed_at timestamptz,
  was_correct boolean,
  request_key uuid,
  unique (user_id, source, source_id, source_question),
  check ((stage = 2) = (due_at is null))
);
alter table private.saved_mistakes enable row level security;
revoke all on private.saved_mistakes from public, anon, authenticated;

create function private.open_saved_mistakes(p_user uuid) returns setof private.saved_mistakes
language sql stable set search_path = '' as $$
  select s.* from private.saved_mistakes s
  where s.user_id = p_user and s.stage < 2
    and exists (
      select 1 from public.enrollments e join public.course_offerings o on o.id = e.offering_id
      where e.user_id = p_user and e.ended_at is null and o.course_id = s.course_id and o.status = 'published')
    -- Never explain a question while the student is writing the same class quiz again.
    and not (s.source = 'class_quiz' and exists (
      select 1 from private.lecturer_course_quiz_attempts a
      where a.user_id = p_user and a.quiz_id::text = s.source_id and a.submitted_at is null and a.expires_at > now()));
$$;

-- p_question: prompt, options (texts), correct (position), accepted_answers, explanation, option_explanations by position.
create function private.save_mistake(p_user uuid, p_source text, p_source_id text, p_source_question text, p_course uuid, p_topic text, p_question jsonb, p_correct boolean, p_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ids jsonb;
begin
  if p_correct then
    -- Right again after the gap counts as remembering it, as with bank questions.
    update private.saved_mistakes set stage = 2, due_at = null, reviewed_at = p_at, was_correct = true
    where user_id = p_user and source = p_source and source_id = p_source_id and source_question = p_source_question
      and stage < 2 and p_at >= greatest(missed_at, reviewed_at) + interval '3 days';
    return;
  end if;
  select coalesce(jsonb_agg(md5(p_source_id || ':' || p_source_question || ':' || n)::uuid order by n), '[]'::jsonb) into v_ids
  from generate_series(0, coalesce(jsonb_array_length(p_question->'options'), 0) - 1) n;
  insert into private.saved_mistakes as s (user_id, source, source_id, source_question, course_id, topic, question, missed_at, due_at)
  values (p_user, p_source, p_source_id, p_source_question, p_course, left(p_topic, 200), jsonb_build_object(
      'prompt', p_question->>'prompt',
      'answer_format', case when v_ids = '[]'::jsonb then 'fill_in_gap' else 'standard' end,
      'options', coalesce((select jsonb_agg(jsonb_build_object('id', v_ids->>(n - 1)::int, 'body', o) order by n)
        from jsonb_array_elements_text(p_question->'options') with ordinality x(o, n)), '[]'::jsonb),
      'correct_option_id', v_ids->>(p_question->>'correct')::int,
      'accepted_answers', p_question->'accepted_answers',
      'explanation', coalesce(p_question->>'explanation', ''),
      'option_explanations', coalesce((select jsonb_object_agg(v_ids->>e.key::int, e.value)
        from jsonb_each(case when jsonb_typeof(p_question->'option_explanations') = 'object' then p_question->'option_explanations' else '{}'::jsonb end) e
        where e.key ~ '^[0-9]{1,2}$' and v_ids->>e.key::int is not null), '{}'::jsonb)),
    p_at, p_at + interval '3 days')
  on conflict (user_id, source, source_id, source_question) do update
    set question = excluded.question, topic = excluded.topic, missed_at = excluded.missed_at, due_at = excluded.due_at,
        stage = 0, reviewed_at = null, was_correct = null, request_key = null
    where excluded.missed_at > s.missed_at;
end $$;

create function private.collect_class_quiz_mistakes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_quiz private.lecturer_course_quizzes; v_course uuid; r record;
begin
  -- A problem here must never stop a student from handing in a quiz.
  begin
    select * into v_quiz from private.lecturer_course_quizzes where id = new.quiz_id;
    if coalesce(v_quiz.settings->>'feedback_mode', 'after_submit') = 'after_submit' and v_quiz.status <> 'cancelled' then
      select course_id into v_course from public.course_offerings where id = v_quiz.offering_id;
      for r in
        select (q.n - 1)::text as position, q.v as question, new.answers->>(q.n - 1)::text as answer, coalesce(q.v->>'type', 'mcq') as type
        from jsonb_array_elements(v_quiz.questions) with ordinality q(v, n)
        where coalesce(q.v->>'type', 'mcq') in ('mcq', 'fill_blank') and nullif(btrim(new.answers->>(q.n - 1)::text), '') is not null
      loop
        perform private.save_mistake(new.user_id, 'class_quiz', new.quiz_id::text, r.position, v_course, v_quiz.title,
          case when r.type = 'mcq' then r.question else jsonb_build_object('prompt', r.question->>'prompt',
            'accepted_answers', jsonb_build_array(r.question->>'expected_answer'), 'explanation', r.question->>'explanation') end,
          case when r.type = 'mcq' then r.answer = r.question->>'correct'
            else lower(btrim(r.answer)) = lower(btrim(r.question->>'expected_answer')) end,
          new.submitted_at);
      end loop;
    end if;
  exception when others then
    raise warning 'class quiz mistakes were not collected: %', sqlerrm;
  end;
  return null;
end $$;
create trigger collect_mistakes after update of submitted_at on private.lecturer_course_quiz_attempts
  for each row when (old.submitted_at is null and new.submitted_at is not null) execute function private.collect_class_quiz_mistakes();

-- Called after a past paper is finished. p_answers holds the chosen position or typed text by question id.
create function public.record_past_paper_answers_v1(p_offering_id uuid, p_paper_id text, p_revision integer, p_answers jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_version private.past_paper_versions; r record; v_saved integer := 0;
begin
  perform private.require_offering_enrollment(u, p_offering_id);
  select v.* into v_version from private.past_paper_sessions s
  join private.past_paper_versions v on (v.paper_id, v.revision) = (s.paper_id, s.revision)
  where s.user_id = u and s.offering_id = p_offering_id and s.paper_id = p_paper_id and s.revision = p_revision;
  if v_version.paper_id is null then perform private.raise_error('NOT_FOUND'); end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or octet_length(p_answers::text) > 500000 then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  for r in
    select q.v as question, coalesce(q.v->>'type', 'mcq') as type, p_answers->(q.v->>'id') as answer
    from jsonb_array_elements(v_version.document->'questions') q(v)
    where p_answers ? (q.v->>'id')
  loop
    -- Only questions with a confirmed answer.
    if r.type = 'mcq' and jsonb_typeof(r.question->'correct') = 'number' and jsonb_typeof(r.answer) = 'number' then
      perform private.save_mistake(u, 'past_paper', p_paper_id, r.question->>'id', v_version.course_id, v_version.document->>'title',
        r.question || jsonb_build_object('explanation', r.question->'solution'->>'text'), r.answer = r.question->'correct', now());
      v_saved := v_saved + 1;
    elsif r.type = 'fill_in_gap' and r.question->'verified' = 'true'::jsonb and jsonb_typeof(r.question->'acceptedAnswers') = 'array'
      and jsonb_array_length(r.question->'acceptedAnswers') > 0 and jsonb_typeof(r.answer) = 'string' and btrim(r.answer #>> '{}') <> '' then
      perform private.save_mistake(u, 'past_paper', p_paper_id, r.question->>'id', v_version.course_id, v_version.document->>'title',
        jsonb_build_object('prompt', r.question->>'prompt', 'accepted_answers', r.question->'acceptedAnswers', 'explanation', r.question->'solution'->>'text'),
        private.gap_answer_matches(r.answer #>> '{}', jsonb_build_array(jsonb_build_object('accepted_answers', r.question->'acceptedAnswers'))), now());
      v_saved := v_saved + 1;
    end if;
  end loop;
  return private.envelope(jsonb_build_object('checked', v_saved));
end $$;

create function private.check_saved_mistake(p_user uuid, p_id uuid, p_option_id uuid, p_text text, p_request_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.saved_mistakes; v_correct boolean; v_stage smallint;
begin
  select * into v from private.saved_mistakes where id = p_id and user_id = p_user for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if v.request_key is distinct from p_request_key then
    if v.due_at is null or v.due_at > now() or not exists (select 1 from private.open_saved_mistakes(p_user) s where s.id = p_id) then
      perform private.raise_error('NOT_FOUND', 'This question is not waiting for you any more.');
    end if;
    if v.question->>'answer_format' = 'fill_in_gap' then
      if p_text is null or char_length(p_text) > 240 or p_option_id is not null then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('text_answer', 'required'));
      end if;
      v_correct := private.gap_answer_matches(p_text, jsonb_build_array(jsonb_build_object('accepted_answers', v.question->'accepted_answers')));
    else
      if p_text is not null or not exists (select 1 from jsonb_array_elements(v.question->'options') o where o->>'id' = p_option_id::text) then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('option_id', 'option_not_in_question'));
      end if;
      v_correct := p_option_id::text = v.question->>'correct_option_id';
    end if;
    v_stage := case when v_correct then v.stage + 1 else 0 end;
    update private.saved_mistakes set stage = v_stage, was_correct = v_correct, reviewed_at = now(), request_key = p_request_key,
      due_at = case v_stage when 0 then now() + interval '3 days' when 1 then now() + interval '7 days' end
    where id = p_id returning * into v;
  end if;
  return private.envelope(jsonb_build_object(
    'question_version_id', v.id, 'is_correct', v.was_correct, 'correct_option_id', v.question->>'correct_option_id',
    'correct_text_answer', v.question->'accepted_answers'->>0, 'explanation', v.question->>'explanation', 'steps', '[]'::jsonb,
    'option_explanations', v.question->'option_explanations', 'note_references', '[]'::jsonb, 'due_at', v.due_at), p_request_key);
end $$;

create or replace function private.my_mistakes(p_user uuid)
returns table (question_id uuid, question_version_id uuid, course_id uuid, lesson_id uuid,
               missed_at timestamptz, stage smallint, due_at timestamptz)
language sql stable set search_path = '' as $$
  with answers as (
    select 'attempt' as source, v.question_id, coalesce(ans.locked_at, at.finalized_at) as answered_at,
           coalesce(ans.is_correct, ans.option_id = k.correct_option_id) as correct
    from public.assessment_attempts at
    join public.attempt_answers ans on ans.attempt_id = at.id
    join public.question_versions v on v.id = ans.question_version_id
    left join private.question_answer_keys k on k.question_version_id = v.id
    where at.user_id = p_user
      and (at.status in ('submitted', 'expired')
        or (at.status = 'active' and at.feedback_mode = 'immediate' and ans.locked_at is not null))
    union all
    -- Battles show their answers as soon as they end.
    select 'battle', v.question_id, b.finalized_at, ans.is_correct
    from public.battle_answers ans
    join public.battles b on b.id = ans.battle_id and b.state = 'finished'
    join public.question_versions v on v.id = ans.question_version_id
    where ans.user_id = p_user and (ans.option_id is not null or ans.text_answer is not null)
    union all
    select 'shared', v.question_id, e.submitted_at, ans.is_correct
    from private.shared_quiz_answers ans
    join private.shared_quiz_entries e on e.quiz_id = ans.quiz_id and e.user_id = ans.user_id
    join public.question_versions v on v.id = ans.question_version_id
    where ans.user_id = p_user
  ), missed as (
    select a.question_id, max(a.answered_at) as missed_at, bool_or(a.source = 'battle') as in_battle from answers a where a.correct = false group by a.question_id
  ), tracked as (
    select m.question_id, m.missed_at, m.in_battle, r.reviewed_at, r.due_at,
           case when r.question_id is null then 0::smallint else r.stage end as stage,
           r.question_id is not null as reviewed
    from missed m
    left join private.mistake_reviews r
      on r.user_id = p_user and r.question_id = m.question_id and r.reviewed_at > m.missed_at
  )
  select t.question_id, v.id, q.course_id, q.lesson_id, t.missed_at, t.stage,
         case when t.reviewed then t.due_at else t.missed_at + interval '3 days' end
  from tracked t
  join public.questions q on q.id = t.question_id and (q.pool = 'learning' or t.in_battle)
  join lateral (
    select qv.id from public.question_versions qv
    where qv.question_id = q.id and qv.status = 'published' order by qv.version desc limit 1
  ) v on true
  where t.stage < 2
    -- Getting it right in a normal quiz after the gap counts as remembering it.
    and not exists (
      select 1 from answers a where a.question_id = t.question_id and a.correct
        and a.answered_at >= greatest(t.missed_at, case when t.stage = 0 then t.reviewed_at end) + interval '3 days')
    and exists (
      select 1 from public.enrollments e join public.course_offerings o on o.id = e.offering_id
      where e.user_id = p_user and e.ended_at is null and o.course_id = q.course_id and o.status = 'published')
    -- Never explain a question that is part of a quiz or mock the student is still writing.
    and not exists (
      select 1 from public.assessment_attempts at
      join public.attempt_questions aq on aq.attempt_id = at.id
      join public.question_versions other on other.id = aq.question_version_id
      where at.user_id = p_user and at.status = 'active' and other.question_id = q.id
        and (at.expires_at is null or at.expires_at > now()))
    and not exists (
      select 1 from public.battle_participants bp
      join public.battles b on b.id = bp.battle_id and b.state in ('waiting', 'ready', 'countdown', 'active')
      join public.battle_questions bq on bq.battle_id = b.id
      join public.question_versions other on other.id = bq.question_version_id
      where bp.user_id = p_user and other.question_id = q.id);
$$;

create or replace function public.get_my_mistakes_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_user(); v_result jsonb;
begin
  with mine as materialized (
    select m.question_version_id, m.stage, m.missed_at, m.due_at, v.prompt, v.answer_format, c.code, l.title as topic,
      m.lesson_id, 'bank' as source, null::jsonb as saved
    from private.my_mistakes(v_uid) m
    join public.question_versions v on v.id = m.question_version_id
    join public.courses c on c.id = m.course_id
    left join lateral (
      select lv.title from public.lesson_versions lv
      where lv.lesson_id = m.lesson_id and lv.status = 'published' order by lv.version desc limit 1
    ) l on true
    union all
    select s.id, s.stage, s.missed_at, s.due_at, s.question->>'prompt', s.question->>'answer_format', c.code, s.topic,
      null, s.source, s.question
    from private.open_saved_mistakes(v_uid) s join public.courses c on c.id = s.course_id
  )
  select jsonb_build_object(
    'due_count', (select count(*) from mine where due_at <= now()),
    'waiting_count', (select count(*) from mine where due_at > now()),
    'due', coalesce((select jsonb_agg(jsonb_build_object(
        'question_version_id', d.question_version_id, 'course_code', d.code, 'topic', d.topic,
        'prompt', d.prompt, 'answer_format', d.answer_format, 'missed_at', d.missed_at, 'source', d.source,
        'options', case when d.saved is not null then coalesce((select jsonb_agg(jsonb_build_object('id', o->>'id', 'body', o->>'body')
            order by md5(o->>'id' || d.stage || d.missed_at::text)) from jsonb_array_elements(d.saved->'options') o), '[]'::jsonb) else coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'body', o.body)
            order by md5(o.id::text || d.stage || d.missed_at::text))
          from public.question_options o where o.question_version_id = d.question_version_id), '[]'::jsonb) end
      ) order by d.due_at, d.question_version_id)
      from (select * from mine where due_at <= now() order by due_at, question_version_id limit 10) d), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object(
        'question_version_id', w.question_version_id, 'course_code', w.code, 'topic', w.topic,
        'prompt', w.prompt, 'due_at', w.due_at, 'source', w.source) order by w.due_at, w.question_version_id)
      from (select * from mine where due_at > now() order by due_at, question_version_id limit 30) w), '[]'::jsonb),
    -- Where the misses pile up, so the student knows what to read again.
    'topics', coalesce((select jsonb_agg(jsonb_build_object(
        'course_code', t.code, 'topic', t.topic, 'lesson_id', t.lesson_id, 'count', t.n) order by t.n desc, t.code, t.topic)
      from (select code, topic, lesson_id, count(*) as n from mine where topic is not null
        group by code, topic, lesson_id order by n desc, code, topic limit 8) t), '[]'::jsonb)
  ) into v_result;
  return private.envelope(v_result);
end $$;

create or replace function public.check_my_mistake_v1(p_question_version_id uuid, p_option_id uuid, p_text_answer text, p_request_key uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_version public.question_versions;
  v_key private.question_answer_keys;
  v_review private.mistake_reviews;
  v_mistake record;
  v_text text := nullif(btrim(p_text_answer), '');
  v_correct boolean;
  v_stage smallint;
begin
  perform private.assert_client_supported();
  perform private.require_request_key(p_request_key);
  select * into v_version from public.question_versions where id = p_question_version_id;
  if not found then return private.check_saved_mistake(v_uid, p_question_version_id, p_option_id, v_text, p_request_key); end if;
  perform pg_advisory_xact_lock(hashtextextended('mistake:' || v_uid || ':' || v_version.question_id, 0));

  select * into v_review from private.mistake_reviews
  where user_id = v_uid and question_id = v_version.question_id and request_key = p_request_key;
  if not found then
    select * into v_mistake from private.my_mistakes(v_uid) m
    where m.question_version_id = p_question_version_id and m.due_at <= now();
    if not found then perform private.raise_error('NOT_FOUND', 'This question is not waiting for you any more.'); end if;
  end if;
  select * into v_key from private.question_answer_keys where question_version_id = p_question_version_id;
  if v_key.question_version_id is null then perform private.raise_error('NOT_FOUND'); end if;

  if v_review.user_id is null then
    if v_version.answer_format = 'fill_in_gap' then
      if v_text is null or char_length(v_text) > 240 or p_option_id is not null then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('text_answer', 'required'));
      end if;
      v_correct := private.gap_answer_matches(v_text, v_key.gap_answers);
    else
      if p_text_answer is not null or not exists (select 1 from public.question_options o
          where o.id = p_option_id and o.question_version_id = p_question_version_id) then
        perform private.raise_error('VALIDATION_FAILED', null, jsonb_build_object('option_id', 'option_not_in_question'));
      end if;
      v_correct := p_option_id = v_key.correct_option_id;
    end if;
    v_stage := case when v_correct then v_mistake.stage + 1 else 0 end;
    insert into private.mistake_reviews (user_id, question_id, stage, due_at, reviewed_at, was_correct, request_key)
    values (v_uid, v_version.question_id, v_stage,
      case v_stage when 0 then now() + interval '3 days' when 1 then now() + interval '7 days' end,
      now(), v_correct, p_request_key)
    on conflict (user_id, question_id) do update
      set stage = excluded.stage, due_at = excluded.due_at, reviewed_at = excluded.reviewed_at,
          was_correct = excluded.was_correct, request_key = excluded.request_key
    returning * into v_review;
  end if;

  return private.envelope(private.practice_correction(p_question_version_id) || jsonb_build_object(
    'question_version_id', p_question_version_id,
    'is_correct', v_review.was_correct,
    'correct_option_id', v_key.correct_option_id,
    'correct_text_answer', v_key.gap_answers->0->'accepted_answers'->>0,
    'explanation', v_key.explanation,
    'steps', coalesce((select to_jsonb(o.steps) from public.question_options o where o.id = v_key.correct_option_id), '[]'::jsonb),
    'due_at', v_review.due_at), p_request_key);
end $$;

revoke all on function private.open_saved_mistakes(uuid),
  private.save_mistake(uuid, text, text, text, uuid, text, jsonb, boolean, timestamptz),
  private.collect_class_quiz_mistakes(), private.check_saved_mistake(uuid, uuid, uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.record_past_paper_answers_v1(uuid, text, integer, jsonb) from public, anon;
grant execute on function public.record_past_paper_answers_v1(uuid, text, integer, jsonb) to authenticated;

commit;
