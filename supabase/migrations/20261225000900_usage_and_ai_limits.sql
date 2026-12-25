begin;

-- How many times each person used an AI tool on a Lagos day.
create table private.ai_uses (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  day date not null,
  uses integer not null check (uses > 0),
  primary key (user_id, day, kind)
);
create table private.ai_limits (kind text primary key, per_day integer not null check (per_day >= 0));
insert into private.ai_limits(kind, per_day) values ('scan', 20), ('quiz_generate', 15), ('quiz_import', 10), ('past_paper_import', 60);

-- Daily counts of what people use. No answers, names or page contents.
create table private.usage_daily (
  day date not null,
  event text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  uses integer not null check (uses > 0),
  primary key (day, event, user_id)
);
create index usage_daily_user on private.usage_daily(user_id);
alter table private.ai_uses enable row level security;
alter table private.ai_limits enable row level security;
alter table private.usage_daily enable row level security;
revoke all on private.ai_uses, private.ai_limits, private.usage_daily from public, anon, authenticated;

-- Counts one use, or refuses when today's are gone.
create function public.claim_ai_use_v1(p_kind text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_limit integer; v_uses integer;
begin
  select per_day into v_limit from private.ai_limits where kind = p_kind;
  if v_limit is null then perform private.raise_error('VALIDATION_FAILED'); end if;
  insert into private.ai_uses as a (user_id, kind, day, uses) select u, p_kind, private.lagos_date(), 1 where v_limit > 0
  on conflict (user_id, day, kind) do update set uses = a.uses + 1 where a.uses < v_limit
  returning uses into v_uses;
  if v_uses is null then
    perform private.raise_error('RATE_LIMITED', format('You have used this %s times today, which is the daily limit. It opens again tomorrow.', v_limit));
  end if;
  return private.envelope(jsonb_build_object('used', v_uses, 'limit', v_limit));
end $$;

create function public.record_usage_v1(p_events jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  if p_events is null or jsonb_typeof(p_events) <> 'object' or octet_length(p_events::text) > 4000 then perform private.raise_error('VALIDATION_FAILED'); end if;
  insert into private.usage_daily as d (day, event, user_id, uses)
  select private.lagos_date(), e.key, u, least((e.value #>> '{}')::numeric, 500)::integer from jsonb_each(p_events) e
  where e.key ~ '^[a-z_]{3,40}$' and jsonb_typeof(e.value) = 'number' and (e.value #>> '{}')::numeric >= 1
  order by e.key
  on conflict (day, event, user_id) do update set uses = least(d.uses + excluded.uses, 100000);
  -- One person cannot fill the table with made-up names.
  if (select count(*) from private.usage_daily where user_id = u and day = private.lagos_date()) > 60 then perform private.raise_error('RATE_LIMITED'); end if;
end $$;

create function public.admin_usage_v1(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_from date := private.lagos_date() - (least(greatest(coalesce(p_days, 7), 1), 90) - 1);
begin
  perform private.require_admin();
  return private.envelope(jsonb_build_object(
    'people', (select count(distinct user_id) from private.usage_daily where day >= v_from),
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'people', d.people) order by d.day)
      from (select day, count(distinct user_id) as people from private.usage_daily where day >= v_from group by day) d), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('event', e.event, 'people', e.people, 'uses', e.uses) order by e.uses desc)
      from (select event, count(distinct user_id) as people, sum(uses) as uses from private.usage_daily where day >= v_from group by event) e), '[]'::jsonb),
    'ai', coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'per_day', l.per_day,
        'uses', (select coalesce(sum(a.uses), 0) from private.ai_uses a where a.kind = l.kind and a.day >= v_from)) order by l.kind)
      from private.ai_limits l), '[]'::jsonb)));
end $$;

revoke all on function public.claim_ai_use_v1(text), public.record_usage_v1(jsonb), public.admin_usage_v1(integer) from public, anon;
grant execute on function public.claim_ai_use_v1(text), public.record_usage_v1(jsonb), public.admin_usage_v1(integer) to authenticated;

commit;
