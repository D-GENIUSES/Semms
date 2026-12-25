begin;

-- Where a student stands with each question they missed. The misses themselves stay in attempt_answers.
create table private.mistake_reviews (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  -- Right answers in a row since the last miss.
  stage smallint not null check (stage between 0 and 2),
  -- Null once the question has been answered correctly twice.
  due_at timestamptz,
  reviewed_at timestamptz not null,
  was_correct boolean not null,
  request_key uuid not null,
  primary key (user_id, question_id),
  check ((stage = 2) = (due_at is null))
);
alter table private.mistake_reviews enable row level security;
revoke all on private.mistake_reviews from public, anon, authenticated;

-- Learning questions the student got wrong in results they have already been shown. A question comes back
-- three days after a miss and once more a week after a right answer.
create function private.my_mistakes(p_user uuid)
returns table (question_id uuid, question_version_id uuid, course_id uuid, lesson_id uuid,
               missed_at timestamptz, stage smallint, due_at timestamptz)
language sql stable set search_path = '' as $$
  with answers as (
    select v.question_id, coalesce(ans.locked_at, at.finalized_at) as answered_at,
           coalesce(ans.is_correct, ans.option_id = k.correct_option_id) as correct
    from public.assessment_attempts at
    join public.attempt_answers ans on ans.attempt_id = at.id
    join public.question_versions v on v.id = ans.question_version_id
    left join private.question_answer_keys k on k.question_version_id = v.id
    where at.user_id = p_user
      and (at.status in ('submitted', 'expired')
        or (at.status = 'active' and at.feedback_mode = 'immediate' and ans.locked_at is not null))
  ), missed as (
    select a.question_id, max(a.answered_at) as missed_at from answers a where a.correct = false group by a.question_id
  ), tracked as (
    select m.question_id, m.missed_at, r.reviewed_at, r.due_at,
           case when r.question_id is null then 0::smallint else r.stage end as stage,
           r.question_id is not null as reviewed
    from missed m
    left join private.mistake_reviews r
      on r.user_id = p_user and r.question_id = m.question_id and r.reviewed_at > m.missed_at
  )
  select t.question_id, v.id, q.course_id, q.lesson_id, t.missed_at, t.stage,
         case when t.reviewed then t.due_at else t.missed_at + interval '3 days' end
  from tracked t
  join public.questions q on q.id = t.question_id and q.pool = 'learning'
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
        and (at.expires_at is null or at.expires_at > now()));
$$;
revoke all on function private.my_mistakes(uuid) from public, anon, authenticated;

-- Questions only: answers and explanations come from check_my_mistake_v1, one at a time.
create function public.get_my_mistakes_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_user(); v_result jsonb;
begin
  with mine as materialized (
    select m.*, v.prompt, v.answer_format, c.code, l.title as topic
    from private.my_mistakes(v_uid) m
    join public.question_versions v on v.id = m.question_version_id
    join public.courses c on c.id = m.course_id
    left join lateral (
      select lv.title from public.lesson_versions lv
      where lv.lesson_id = m.lesson_id and lv.status = 'published' order by lv.version desc limit 1
    ) l on true
  )
  select jsonb_build_object(
    'due_count', (select count(*) from mine where due_at <= now()),
    'waiting_count', (select count(*) from mine where due_at > now()),
    'due', coalesce((select jsonb_agg(jsonb_build_object(
        'question_version_id', d.question_version_id, 'course_code', d.code, 'topic', d.topic,
        'prompt', d.prompt, 'answer_format', d.answer_format, 'missed_at', d.missed_at,
        'options', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'body', o.body)
            order by md5(o.id::text || d.stage || d.missed_at::text))
          from public.question_options o where o.question_version_id = d.question_version_id), '[]'::jsonb)
      ) order by d.due_at, d.question_id)
      from (select * from mine where due_at <= now() order by due_at, question_id limit 10) d), '[]'::jsonb),
    'waiting', coalesce((select jsonb_agg(jsonb_build_object(
        'question_version_id', w.question_version_id, 'course_code', w.code, 'topic', w.topic,
        'prompt', w.prompt, 'due_at', w.due_at) order by w.due_at, w.question_id)
      from (select * from mine where due_at > now() order by due_at, question_id limit 30) w), '[]'::jsonb)
  ) into v_result;
  return private.envelope(v_result);
end $$;

create function public.check_my_mistake_v1(p_question_version_id uuid, p_option_id uuid, p_text_answer text, p_request_key uuid)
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
  if not found then perform private.raise_error('NOT_FOUND'); end if;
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

revoke all on function public.get_my_mistakes_v1() from public, anon;
revoke all on function public.check_my_mistake_v1(uuid, uuid, text, uuid) from public, anon;
grant execute on function public.get_my_mistakes_v1() to authenticated;
grant execute on function public.check_my_mistake_v1(uuid, uuid, text, uuid) to authenticated;

commit;
