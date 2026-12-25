begin;

-- The Announcements page on Home. Inbox notifications expire after a day, so the page reads the posts themselves.
create table private.announcement_reads (
  user_id uuid not null references public.profiles(id) on delete cascade,
  announcement_id uuid not null references private.announcements(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, announcement_id)
);
create index announcement_reads_announcement on private.announcement_reads (announcement_id);
alter table private.announcement_reads enable row level security;
revoke all on private.announcement_reads from public, anon, authenticated;

-- Only posts sent by admins. A course post reaches the classes that share the course and semester, as it does when sent.
create function private.announcements_for(p_user uuid)
returns table (id uuid, title text, body text, target text, sent_at timestamptz, course_code text, read_at timestamptz)
language sql stable set search_path = '' as $$
  select a.id, a.title, a.body, a.target, coalesce(a.published_at, a.created_at), c.code, coalesce(seen.read_at, inbox.read_at)
  from private.announcements a
  join public.profiles me on me.id = p_user
  left join public.course_offerings o on a.audience = 'offering' and o.id::text = lower(a.audience_id)
  left join public.courses c on c.id = o.course_id
  left join private.announcement_reads seen on seen.announcement_id = a.id and seen.user_id = p_user
  left join public.notifications inbox on inbox.event_key = 'announcement:' || a.id || ':' || p_user
  where a.status = 'published'
    -- Lecturers can only post to a class, so every other post came from an admin.
    and (a.audience <> 'offering' or exists (select 1 from public.user_roles r where r.user_id = a.author_id and r.role = 'admin'))
    and coalesce(a.published_at, a.created_at) > now() - interval '180 days'
    and case a.audience
      when 'everyone' then a.created_at >= me.created_at
      when 'role' then a.created_at >= me.created_at
        and exists (select 1 from public.user_roles r where r.user_id = p_user and r.role = a.audience_id)
      else exists (
        select 1 from private.shared_course_offerings(o.id) sibling
        join public.enrollments e on e.offering_id = sibling
        where e.user_id = p_user and e.ended_at is null)
    end;
$$;

create function public.get_my_announcements_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  return private.envelope(jsonb_build_object('announcements', coalesce((
    select jsonb_agg(to_jsonb(mine) order by mine.sent_at desc, mine.id)
    from (select * from private.announcements_for(u) order by sent_at desc, id limit 60) mine), '[]'::jsonb)));
end $$;

-- One announcement, or every one when no id is given. The copy in the notification inbox is marked too.
create function public.mark_my_announcements_read_v1(p_announcement_id uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); marked uuid[];
begin
  select coalesce(array_agg(id), '{}') into marked from private.announcements_for(u)
  where p_announcement_id is null or id = p_announcement_id;
  if p_announcement_id is not null and cardinality(marked) = 0 then perform private.raise_error('NOT_FOUND'); end if;

  insert into private.announcement_reads (user_id, announcement_id) select u, unnest(marked) on conflict do nothing;
  update public.notifications set read_at = now()
  where user_id = u and read_at is null
    and event_key in (select 'announcement:' || marked_id || ':' || u from unnest(marked) marked_id);
  return private.envelope(jsonb_build_object('marked', cardinality(marked)));
end $$;

revoke all on function private.announcements_for(uuid) from public, anon, authenticated;
revoke all on function public.get_my_announcements_v1(), public.mark_my_announcements_read_v1(uuid) from public, anon;
grant execute on function public.get_my_announcements_v1(), public.mark_my_announcements_read_v1(uuid) to authenticated;

commit;
