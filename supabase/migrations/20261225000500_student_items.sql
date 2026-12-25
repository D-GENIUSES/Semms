begin;

-- Things a student writes for themselves: notes, tasks and countdowns, CGPA courses and exam plans.
-- Each item carries the time it was last changed, so two devices can be merged and the newest change wins.
create table private.student_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('note', 'planner', 'cgpa', 'exam_plan')),
  -- The course offering for notes, otherwise empty.
  scope text not null default '' check (length(scope) <= 64),
  item_id text not null check (length(item_id) between 1 and 64),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_ms bigint not null,
  deleted boolean not null default false,
  primary key (user_id, kind, scope, item_id)
);
alter table private.student_items enable row level security;
revoke all on private.student_items from public, anon, authenticated;

-- Saves the items that changed on this device and returns everything the account has.
create function public.sync_my_items_v1(p_kind text, p_scope text default '', p_items jsonb default '[]') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.require_user();
  v_scope text := coalesce(p_scope, '');
  v_latest bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if p_kind is null or p_kind not in ('note', 'planner', 'cgpa', 'exam_plan') or length(v_scope) > 64
    or p_items is null or jsonb_typeof(p_items) <> 'array' then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  if jsonb_array_length(p_items) > 500 or exists (
    select 1 from jsonb_array_elements(p_items) i
    where jsonb_typeof(i) <> 'object' or coalesce(length(i->>'id'), 0) not between 1 and 64
      or coalesce(jsonb_typeof(i->'updated'), '') <> 'number'
      or coalesce(jsonb_typeof(i->'data'), '') <> 'object' or octet_length((i->'data')::text) > 200000
  ) then
    perform private.raise_error('VALIDATION_FAILED', 'One of these is too long to save.');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('student-items:' || u, 0));
  insert into private.student_items as saved (user_id, kind, scope, item_id, data, updated_ms, deleted)
  select distinct on (i->>'id') u, p_kind, v_scope, i->>'id',
    case when i->'deleted' = 'true'::jsonb then '{}'::jsonb else i->'data' end,
    -- A phone with a wrong clock must not win for ever.
    least((i->>'updated')::numeric, v_latest)::bigint, coalesce(i->'deleted' = 'true'::jsonb, false)
  from jsonb_array_elements(p_items) i
  order by i->>'id', (i->>'updated')::numeric desc
  on conflict (user_id, kind, scope, item_id) do update
    set data = excluded.data, updated_ms = excluded.updated_ms, deleted = excluded.deleted
    where excluded.updated_ms > saved.updated_ms;

  if (select count(*) > 2000 or sum(octet_length(data::text)) > 5000000 from private.student_items where user_id = u) then
    perform private.raise_error('VALIDATION_FAILED', 'You have reached the most that can be saved. Delete something first.');
  end if;
  return private.envelope(jsonb_build_object('items', coalesce((
    select jsonb_agg(jsonb_build_object('id', item_id, 'data', data, 'updated', updated_ms, 'deleted', deleted) order by updated_ms)
    from private.student_items where user_id = u and kind = p_kind and scope = v_scope), '[]'::jsonb)));
end $$;
revoke all on function public.sync_my_items_v1(text, text, jsonb) from public, anon;
grant execute on function public.sync_my_items_v1(text, text, jsonb) to authenticated;

-- Opening a past paper used to stop an account from being deleted.
alter table private.past_paper_sessions drop constraint past_paper_sessions_user_id_fkey;
alter table private.past_paper_sessions add constraint past_paper_sessions_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

commit;
