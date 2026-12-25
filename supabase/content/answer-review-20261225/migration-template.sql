-- Checked answers and a reason for every option. Written by scripts/import-answer-review.mjs; do not edit by hand.
-- A question is only changed when it still reads exactly as it did when it was checked. Anything edited since is left alone.

create function private.apply_answer_review(p_document jsonb, p_changes jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_set(p_document, '{questions}', coalesce(jsonb_agg(
      case when c.value is null then q.value
        when c.value->'set' ? 'prompt' then (q.value - 'solution') || (c.value->'set')
        when q.value ? 'option_explanations' then q.value
        else q.value || (c.value->'set') end order by q.position)
      filter (where c.value is null or jsonb_typeof(c.value->'set') = 'object'), '[]'::jsonb))
  from jsonb_array_elements(p_document->'questions') with ordinality q(value, position)
  left join lateral (select x.value from jsonb_array_elements(p_changes) x
    where x.value->>'id' = q.value->>'id' and x.value->'prompt' = q.value->'prompt'
      and x.value->'options' = q.value->'options' and x.value->'correct' = q.value->'correct' limit 1) c on true
$$;

do $migration$
declare
  v_changes jsonb := /*PAPERS*/;
  v_mine jsonb;
  v_paper private.past_paper_bank;
  v_live jsonb; v_next jsonb; v_draft jsonb; v_revision integer; v_ahead boolean;
begin
  for v_paper in select * from private.past_paper_bank order by id for update loop
    select jsonb_agg(value) into v_mine from jsonb_array_elements(v_changes)
      where regexp_replace(value->>'id', '-q[0-9]+$', '') = v_paper.id;
    continue when v_mine is null;
    v_draft := private.apply_answer_review(v_paper.draft, v_mine);
    v_live := null; v_next := null;
    if v_paper.published_revision is not null and v_paper.deleted_at is null then
      select document into v_live from private.past_paper_versions where paper_id = v_paper.id and revision = v_paper.published_revision;
      v_next := private.apply_answer_review(v_live, v_mine);
    end if;
    continue when v_draft = v_paper.draft and v_next is not distinct from v_live;
    v_revision := v_paper.revision + 1;
    -- Someone's unpublished edits stay unpublished: the draft is then one revision ahead of what students see.
    v_ahead := v_next is distinct from v_live and v_paper.revision <> v_paper.published_revision;
    if v_next is distinct from v_live then
      insert into private.past_paper_versions(paper_id, revision, university_id, course_id, department_ids, document)
      select paper_id, v_revision, university_id, course_id, department_ids, v_next || jsonb_build_object('revision', v_revision)
      from private.past_paper_versions where paper_id = v_paper.id and revision = v_paper.published_revision;
    end if;
    update private.past_paper_bank set draft = v_draft, updated_at = now(),
      revision = v_revision + case when v_ahead then 1 else 0 end,
      published_revision = case when v_next is distinct from v_live then v_revision else published_revision end
    where id = v_paper.id;
    insert into private.past_paper_audit(paper_id, actor_id, action, revision) values (v_paper.id, null, 'answer_review', v_revision);
  end loop;
end $migration$;

drop function private.apply_answer_review(jsonb, jsonb);

-- The practice bank: reasons are added only where the whole question matches and has none yet.
with review as (
  select value->>'prompt' as prompt, value->>'correct' as correct, value->'reasons' as reasons
  from jsonb_array_elements(/*BANK*/)
), matched as (
  select distinct on (v.id) v.id, r.reasons from review r
  join public.question_versions v on v.prompt = r.prompt and v.status in ('draft', 'published') and v.answer_format = 'standard'
  join private.question_answer_keys k on k.question_version_id = v.id
  join public.question_options right_option on right_option.id = k.correct_option_id and right_option.body = r.correct
  where not exists (select 1 from private.question_option_explanations e where e.question_version_id = v.id)
    and (select jsonb_object_agg(o.body, true) from public.question_options o where o.question_version_id = v.id)
      = (select jsonb_object_agg(key, true) from jsonb_object_keys(r.reasons) key)
    and (select count(*) from public.question_options o where o.question_version_id = v.id)
      = (select count(*) from jsonb_object_keys(r.reasons))
  order by v.id
)
insert into private.question_option_explanations(question_version_id, option_id, explanation)
select m.id, o.id, m.reasons->>o.body from matched m join public.question_options o on o.question_version_id = m.id;

-- Three questions asked about the study pack's own page labels. Saved results keep them; new practice does not show them.
delete from public.topic_check_items where course_code = 'STA 112' and logical_question_key in (/*RETIRED*/);
update public.question_versions v set status = 'retired', retired_at = now(), retired_reason = 'Asked about page labels in the source file, not about statistics.'
from public.questions q join public.courses c on c.id = q.course_id
where q.id = v.question_id and c.code = 'STA 112' and v.status = 'published' and q.logical_key in (/*RETIRED*/);
