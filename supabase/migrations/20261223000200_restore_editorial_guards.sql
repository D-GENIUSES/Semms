-- Match the existing private-schema policy for editorial state.
alter table private.editorial_settings enable row level security;
alter table private.editorial_reviews enable row level security;
alter table private.editorial_notes enable row level security;
alter table private.admin_saved_views enable row level security;
alter table private.editorial_requests enable row level security;
revoke execute on function private.lesson_version_ready_for_publish(uuid) from public,anon,authenticated;
revoke execute on function public.create_material_ingestion_job_v1(uuid,text,text,text,bigint,text,text,text,integer,jsonb,jsonb,boolean,uuid,text,uuid,uuid,text) from public,anon;

-- Erasing reviewer attribution must not change the immutable editorial revision.
-- guard_version_row still verifies the erasure context and all content columns.
create or replace function private.editorial_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (to_jsonb(new)-array['editorial_revision','reviewer_deleted','status','reviewed_by','published_at','retired_at','retired_by','retired_reason'])
    is distinct from (to_jsonb(old)-array['editorial_revision','reviewer_deleted','status','reviewed_by','published_at','retired_at','retired_by','retired_reason']) then
   new.editorial_revision:=old.editorial_revision+1;
 end if;
 return new;
end $$;

-- Keep league notifications and restore the direct-invitation eligibility check.
do $migration$
declare definition text;
begin
  select pg_get_functiondef('private.push_relevant(public.notifications)'::regprocedure) into definition;
  if strpos(definition,'private.are_friends(n.user_id,b.created_by)') > 0 then
    execute replace(definition,'private.are_friends(n.user_id,b.created_by)',
      'private.can_view_public_profile(n.user_id,b.created_by)');
  end if;
end
$migration$;
