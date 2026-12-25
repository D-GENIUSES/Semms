begin;

-- Class quizzes and course challenges keep a reason for each option, like the question bank already does.
-- Reasons are feedback: they leave the database only where the answer key already does.
create function private.quiz_option_explanations(q jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare result jsonb;
begin
  if q->'option_explanations' is null or jsonb_typeof(q->'option_explanations')='null' then return '{}'::jsonb; end if;
  if jsonb_typeof(q->'option_explanations')<>'object' or exists(
    select 1 from jsonb_each(q->'option_explanations') e
    where e.key !~ '^[0-5]$' or e.key::int>=jsonb_array_length(q->'options')
      or jsonb_typeof(e.value)<>'string' or length(e.value#>>'{}')>4000
  ) then perform private.raise_error('VALIDATION_FAILED','Check the reasons written for each option.'); end if;
  select coalesce(jsonb_object_agg(e.key,btrim(e.value)),'{}'::jsonb) into result
  from jsonb_each_text(q->'option_explanations') e where btrim(e.value)<>'';
  return result;
end $$;
revoke all on function private.quiz_option_explanations(jsonb) from public,anon,authenticated;

do $$ declare definition text; marker text; begin
  -- Class quizzes: save the reasons.
  definition:=pg_get_functiondef('private.quiz_normalize_questions(jsonb)'::regprocedure);
  marker:='''correct'',(q->>''correct'')::int,';
  if position(marker in definition)=0 then raise exception 'Quiz save marker missing'; end if;
  execute replace(definition,marker,marker||'''option_explanations'',private.quiz_option_explanations(q),');

  -- Class quizzes: return them inside the existing reveal branch, moved to the student's shuffled positions.
  definition:=pg_get_functiondef('private.quiz_student_questions(jsonb,integer[],jsonb,boolean)'::regprocedure);
  marker:='item:=item||jsonb_build_object(''correct'',';
  if position(marker in definition)=0 then raise exception 'Quiz reveal marker missing'; end if;
  execute replace(definition,marker,$new$item:=item||jsonb_build_object('option_explanations',coalesce((select jsonb_object_agg((p.pos-1)::text,q->'option_explanations'->>(p.v#>>'{}')) from jsonb_array_elements(perm) with ordinality p(v,pos) where q->'option_explanations' ? (p.v#>>'{}')),'{}'::jsonb),'correct',$new$);

  -- Challenges: save the reasons; bank questions bring their reviewed ones with them.
  definition:=pg_get_functiondef('public.save_course_challenge_v1(uuid,uuid,integer,jsonb)'::regprocedure);
  marker:='''explanation'',k.explanation)';
  if position(marker in definition)=0 then raise exception 'Challenge bank marker missing'; end if;
  definition:=replace(definition,marker,$new$'explanation',k.explanation,'option_explanations',(select coalesce(jsonb_object_agg((o.n-1)::text,e.explanation),'{}'::jsonb) from (select id,row_number() over(order by position,id) n from public.question_options where question_version_id=v.id) o join private.question_option_explanations e on e.option_id=o.id and e.question_version_id=v.id))$new$);
  marker:='''correct'',(q->>''correct'')::int,';
  if position(marker in definition)=0 then raise exception 'Challenge save marker missing'; end if;
  execute replace(definition,marker,marker||'''option_explanations'',private.quiz_option_explanations(q),');

  -- Challenges: strip them with the answer key until the challenge has finished.
  definition:=pg_get_functiondef('public.get_course_challenge_v1(uuid,uuid)'::regprocedure);
  marker:='q-''correct''-''explanation''-';
  if position(marker in definition)=0 then raise exception 'Challenge hide marker missing'; end if;
  execute replace(definition,marker,'q-''correct''-''explanation''-''option_explanations''-');
end $$;

commit;
