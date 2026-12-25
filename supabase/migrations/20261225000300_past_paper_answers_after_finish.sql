begin;

-- Opening a paper sends only what is needed to sit it. Listing the allowed fields keeps future answer fields private.
create function private.past_paper_without_answers(p jsonb) returns jsonb
language sql immutable set search_path='' as $$
 select p||jsonb_build_object('answersWithheld',true,'questions',coalesce((
  select jsonb_agg((select coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb) from jsonb_each(q.value) e
    where e.key in ('id','type','prompt','options','marks','sourceImage','source','alsoAppearsIn')) order by q.n)
  from jsonb_array_elements(p->'questions') with ordinality q(value,n)),'[]'::jsonb))
$$;
revoke all on function private.past_paper_without_answers(jsonb) from public,anon,authenticated;

do $$ declare definition text; begin
 definition:=pg_get_functiondef('public.open_past_paper_v1(uuid,text)'::regprocedure);
 if position('return v.document;' in definition)=0 then raise exception 'Past paper open marker missing'; end if;
 execute replace(definition,'return v.document;','return private.past_paper_without_answers(v.document)||jsonb_build_object(''revision'',v.revision);');
end $$;

-- The student asks for the answers by finishing. They get the exact revision they sat, even if it was edited since.
create function public.finish_past_paper_v1(p_offering_id uuid,p_paper_id text,p_revision integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=private.require_user(); paper jsonb;
begin
 perform private.require_offering_enrollment(u,p_offering_id);
 select v.document into paper from private.past_paper_sessions s join private.past_paper_versions v on (v.paper_id,v.revision)=(s.paper_id,s.revision)
 where s.user_id=u and s.offering_id=p_offering_id and s.paper_id=p_paper_id and s.revision=p_revision;
 if paper is null then perform private.raise_error('NOT_FOUND','Open this paper before asking for its answers.'); end if;
 return paper||jsonb_build_object('revision',p_revision);
end $$;
revoke all on function public.finish_past_paper_v1(uuid,text,integer) from public,anon;
grant execute on function public.finish_past_paper_v1(uuid,text,integer) to authenticated;

commit;
