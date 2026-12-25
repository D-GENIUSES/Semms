-- Student feed: short text posts that a person checks before anyone else sees them.
-- Every rule lives here, not on the screen: who may read, post and check, two posts a day, blocked words,
-- phone numbers and links, three reports hiding a post, strikes, and posting without waiting after five good posts.
-- Nothing here sends a notification or an email. Announcements are separate and unchanged.
begin;

create table private.feed_settings (
  only_row boolean primary key default true check (only_row),
  -- Closed until an administrator opens it, so no post waits before someone is ready to check it.
  is_open boolean not null default false,
  -- Empty means everyone.
  faculty_ids uuid[] not null default '{}',
  level_ids uuid[] not null default '{}',
  revision integer not null default 1
);
insert into private.feed_settings default values;

create table private.feed_blocked_words (
  word text primary key check (word = lower(btrim(word)) and length(word) between 2 and 40)
);
-- Words that courses such as biology, nursing, law and agriculture need are left out on purpose.
-- A star at the end also blocks longer forms of the word. Administrators can change this list.
insert into private.feed_blocked_words(word) values
  ('fuck*'),('fck'),('fuk'),('shit*'),('bullshit'),('bitch*'),('bastard*'),('asshole*'),('arsehole*'),('ass'),('dick'),('dickhead*'),
  ('prick'),('pussy'),('cunt*'),('whore*'),('slut*'),('wanker*'),('motherfuck*'),('nigga*'),('nigger*'),('faggot*'),
  ('fag'),('retard'),('retarded'),('porn*'),('nudes'),('horny'),('blowjob*'),('boobs'),
  ('idiot*'),('stupid'),('moron*'),('imbecile*'),('kill yourself'),('kys'),
  ('ashawo'),('ashewo'),('olosho'),('oloshi'),('oloriburuku'),('omo ale'),('werey'),('ode buruku'),('nyash'),('yansh'),
  ('mumu'),('olodo'),('anu ofia'),('shege'),('dan iska'),('barawo'),('thunder fire'),('your papa'),('your mama');

create table private.feed_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  -- Name and level as they were when the post was checked, so a later change of name cannot slip past.
  author_name text not null,
  author_level text not null,
  university_id uuid,
  -- Emptied when the student deletes the post.
  body text check (length(body) between 1 and 500),
  -- waiting: nobody but the student and the people who check posts can see it.
  -- hidden: out of the feed until an administrator decides (three reports, or passed on by an approver).
  status text not null check (status in ('waiting','live','refused','hidden','removed','deleted')),
  auto_approved boolean not null default false,
  request_key uuid not null,
  created_at timestamptz not null default now(),
  live_at timestamptz,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  reason text check (reason in ('rude','private','advert','name','off_topic')),
  -- Reports before this moment were already dealt with.
  reports_cleared_at timestamptz,
  passed_by uuid references public.profiles(id) on delete set null,
  passed_at timestamptz,
  unique (author_id, request_key),
  check ((body is null) = (status = 'deleted')),
  check (status <> 'live' or live_at is not null)
);
create index feed_posts_live on private.feed_posts(live_at desc, id desc) where status = 'live';
create index feed_posts_to_check on private.feed_posts(status, created_at) where status in ('waiting','hidden');
create index feed_posts_author on private.feed_posts(author_id, created_at desc);

create table private.feed_reports (
  post_id uuid not null references private.feed_posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('rude','private','advert','name','off_topic')),
  created_at timestamptz not null default now(),
  primary key (post_id, reporter_id)
);
create index feed_reports_reporter on private.feed_reports(reporter_id, created_at desc);

create table private.feed_strikes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- One strike for one post, however often the button is pressed.
  post_id uuid not null unique references private.feed_posts(id) on delete cascade,
  given_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  cancelled_by uuid references public.profiles(id) on delete set null,
  cancelled_at timestamptz
);
create index feed_strikes_user on private.feed_strikes(user_id, created_at desc) where cancelled_at is null;

-- A permission for one account, given by an administrator. It is not an app role.
create table private.feed_approvers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  given_by uuid references public.profiles(id) on delete set null,
  given_at timestamptz not null default now()
);

alter table private.feed_settings enable row level security;
alter table private.feed_blocked_words enable row level security;
alter table private.feed_posts enable row level security;
alter table private.feed_reports enable row level security;
alter table private.feed_strikes enable row level security;
alter table private.feed_approvers enable row level security;
revoke all on private.feed_settings, private.feed_blocked_words, private.feed_posts, private.feed_reports,
  private.feed_strikes, private.feed_approvers from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- What a post may say
-- ---------------------------------------------------------------------------
-- Same letters whatever the font, with invisible characters removed.
create function private.feed_clean(p_text text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(regexp_replace(
    normalize(coalesce(p_text, ''), NFKC),
    '[\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]', '', 'g'),
    E'[\\t\\r\\f\\v \u00A0]+', ' ', 'g'),
    E' ?\\n[ \\n]*\\n ?| ?\\n ?', E'\n', 'g'), E' \n')
$$;

-- Returns why the text is not allowed, in words for the student, or null when it is fine.
create function private.feed_text_problem(p_text text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_text text := lower(private.feed_clean(p_text));
  v_digits text;
  v_links text;
  v_words text;
  v_joined text;
begin
  -- Number keys as emoji still count as digits, and a letter o or l can stand in for one.
  v_digits := translate(regexp_replace(v_text, '[\uFE0F\u20E3]', '', 'g'), 'ol|', '011');
  if v_digits ~ '(^|[^0-9a-z])(\+?[ .()/_-]*2[ .()/_-]*3[ .()/_-]*4[ .()/_-]*0?|0)[ .()/_,*-]*[789][ .()/_,*-]*[01]([ .()/_,*-]*[0-9]){8}($|[^0-9])'
    or regexp_replace(v_text, '[\uFE0F\u20E3]', '', 'g') ~ '[0-9]{9}|\+[0-9]([ .()-]*[0-9]){7}' then
    return 'Phone numbers are not allowed in the feed. Take the number out and try again.';
  end if;

  -- Names of tools that look like web addresses.
  v_links := regexp_replace(v_text, '\m(asp|ado|vb)\.net\M', '', 'g');
  if v_links ~ 'https?:|\mwww\M|[a-z0-9_-](\.|\s+\.\s+|\s*(\(dot\)|\[dot\]|\mdot\M)\s*)(com|org|edu|gov|ng)\M|[a-z0-9_-]+\.(net|info|xyz|ly|io|gg|biz)\M|[a-z0-9_-]{3,}\.[a-z]{2,10}/[^\s]|\m(wa|t|telegram|discord|snapchat)\.(me|gg|com)\M|[^\s@]+@[a-z0-9-]+\.[a-z]' then
    return 'Links and email addresses are not allowed in the feed. Take the link out and try again.';
  end if;

  -- Undo common disguises: digits and signs for letters, stretched letters, and s p a c e d letters.
  v_words := regexp_replace(normalize(v_text, NFD), '[\u0300-\u036F]', '', 'g');
  v_words := translate(regexp_replace(v_words, '!(?=[a-z])', 'i', 'g'), '013457@$|', 'oieastasi');
  v_words := regexp_replace(regexp_replace(v_words, '[''’*_]', '', 'g'), '[^a-z]+', ' ', 'g');
  v_joined := regexp_replace(' ' || v_words || ' ', '(?<= [a-z]) (?=[a-z] )', '', 'g');
  if exists (
    select 1 from private.feed_blocked_words w
    cross join (values (' ' || v_words || ' '), (v_joined),
      (regexp_replace(' ' || v_words || ' ', '([a-z])\1{2,}', '\1', 'g')),
      (regexp_replace(' ' || v_words || ' ', '([a-z])\1{2,}', '\1\1', 'g')),
      (regexp_replace(v_joined, '([a-z])\1{2,}', '\1', 'g'))) t(body)
    where strpos(t.body, ' ' || rtrim(w.word, '*') || case when right(w.word, 1) = '*' then '' else ' ' end) > 0
  ) then
    return 'This has a word that is not allowed in the feed. Change it and try again.';
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------
-- A student in a group the feed is open to. Administrators always may.
create function private.can_read_feed(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.user_is_admin(p_user) or exists (
    select 1 from public.profiles p
    join public.user_roles r on r.user_id = p.id and r.role = 'student'
    cross join private.feed_settings s
    where p.id = p_user and p.deactivated_at is null and s.is_open and p.level_id is not null
      and (s.faculty_ids = '{}' or p.faculty_id = any(s.faculty_ids))
      and (s.level_ids = '{}' or p.level_id = any(s.level_ids))
      and not exists (select 1 from private.pending_registrations q where q.user_id = p_user)
  );
$$;

create function private.feed_strike_count(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.feed_strikes where user_id = p_user and cancelled_at is null;
$$;

-- Null means the student may post. One strike is a warning, two stop posting for a week, three stop it for good.
create function private.feed_block(p_user uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select case when count(*) >= 3 then 'infinity'::timestamptz
    when count(*) = 2 and max(created_at) + interval '7 days' > now() then max(created_at) + interval '7 days' end
  from private.feed_strikes where user_id = p_user and cancelled_at is null;
$$;

-- Good posts: checked by a person and still in the feed. A strike starts the count again.
create function private.feed_good_posts(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.feed_posts f
  where f.author_id = p_user and f.status = 'live' and not f.auto_approved
    and f.created_at > coalesce((select max(s.created_at) from private.feed_strikes s
      where s.user_id = p_user and s.cancelled_at is null), '-infinity');
$$;

-- An approver with a strike cannot check other people's posts.
create function private.can_check_feed(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.user_is_admin(p_user) or (
    exists (select 1 from private.feed_approvers where user_id = p_user)
    and private.can_read_feed(p_user) and private.feed_strike_count(p_user) = 0);
$$;

create function private.require_feed_reader() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user();
begin
  if not private.can_read_feed(u) then
    perform private.raise_error('FORBIDDEN', 'The feed is not open to your account.');
  end if;
  return u;
end;
$$;

-- Active reports: the ones made since an administrator last looked.
create function private.feed_open_reports(p_post private.feed_posts) returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.feed_reports r
  where r.post_id = p_post.id and r.created_at > coalesce(p_post.reports_cleared_at, '-infinity');
$$;

revoke all on function private.feed_clean(text), private.feed_text_problem(text), private.can_read_feed(uuid),
  private.feed_strike_count(uuid), private.feed_block(uuid), private.feed_good_posts(uuid), private.can_check_feed(uuid),
  private.require_feed_reader(), private.feed_open_reports(private.feed_posts) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Students
-- ---------------------------------------------------------------------------
-- Never raises for someone the feed is closed to, so a link to the feed can ask first.
create function public.get_my_feed_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_block timestamptz; v_check boolean;
begin
  if not private.can_read_feed(u) then return private.envelope(jsonb_build_object('open', false)); end if;
  v_block := private.feed_block(u);
  v_check := private.can_check_feed(u);
  return private.envelope(jsonb_build_object(
    'open', true,
    'is_student', exists (select 1 from public.user_roles where user_id = u and role = 'student')
      and exists (select 1 from public.profiles where id = u and level_id is not null),
    'posts_left', greatest(0, 2 - (select count(*) from private.feed_posts where author_id = u
      and (created_at at time zone 'Africa/Lagos')::date = (now() at time zone 'Africa/Lagos')::date)),
    'good_posts', private.feed_good_posts(u), 'good_posts_needed', 5,
    'strikes', private.feed_strike_count(u),
    'last_strike_at', (select max(created_at) from private.feed_strikes where user_id = u and cancelled_at is null),
    'stopped', coalesce(v_block = 'infinity', false),
    'paused_until', case when v_block < 'infinity' then v_block end,
    'can_check', v_check, 'is_admin', private.user_is_admin(u),
    'waiting', case when v_check then (select count(*) from private.feed_posts where status = 'waiting' and author_id <> u) end,
    'mine', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'at', x.created_at,
        'status', x.status, 'reason', x.reason, 'strike', x.strike) order by x.created_at desc)
      from (select f.*, exists (select 1 from private.feed_strikes s where s.post_id = f.id and s.cancelled_at is null) as strike
        from private.feed_posts f where f.author_id = u and f.status <> 'deleted' order by f.created_at desc limit 30) x), '[]'::jsonb)));
end;
$$;

create function public.list_feed_v1(p_before timestamptz default null, p_before_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  u uuid := private.require_feed_reader();
  v_admin boolean := private.user_is_admin(u);
  v_university uuid := (select university_id from public.profiles where id = u);
begin
  return private.envelope((
    with page as (
      select f.id, f.body, f.live_at, f.author_id, f.author_name, f.author_level, p.avatar_path
      from private.feed_posts f join public.profiles p on p.id = f.author_id and p.deactivated_at is null
      where f.status = 'live' and (v_admin or f.university_id = v_university)
        and (p_before is null or (f.live_at, f.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000')))
        and not exists (select 1 from public.friendships b where b.user_low = least(u, f.author_id)
          and b.user_high = greatest(u, f.author_id) and b.state = 'blocked')
      order by f.live_at desc, f.id desc limit 21
    ), shown as (select * from page order by live_at desc, id desc limit 20)
    select jsonb_build_object('more', (select count(*) > 20 from page), 'items', coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'body', body, 'at', live_at, 'name', author_name, 'level', author_level,
      'author_id', author_id, 'avatar_path', avatar_path, 'mine', author_id = u,
      'reported', exists (select 1 from private.feed_reports r where r.post_id = shown.id and r.reporter_id = u),
      'strikes', case when v_admin then private.feed_strike_count(author_id) end
    ) order by live_at desc, id desc), '[]'::jsonb)) from shown));
end;
$$;

create function public.create_feed_post_v1(p_body text, p_request_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := private.require_feed_reader();
  v_body text := private.feed_clean(p_body);
  v_post private.feed_posts;
  v_profile public.profiles;
  v_level text;
  v_problem text;
  v_block timestamptz;
  v_trusted boolean;
begin
  perform private.assert_client_supported();
  perform private.require_request_key(p_request_key);
  -- One post at a time for each student, so two quick taps cannot pass the daily limit.
  perform pg_advisory_xact_lock(hashtextextended('feed:' || u::text, 0));
  select * into v_post from private.feed_posts where author_id = u and request_key = p_request_key;
  if found then return private.envelope(jsonb_build_object('id', v_post.id, 'status', v_post.status), p_request_key); end if;

  select p.* into v_profile from public.profiles p
  join public.user_roles r on r.user_id = p.id and r.role = 'student' where p.id = u;
  select l.label into v_level from public.levels l where l.id = v_profile.level_id;
  if v_level is null then perform private.raise_error('FORBIDDEN', 'Only students can post in the feed.'); end if;
  v_block := private.feed_block(u);
  if v_block = 'infinity' then perform private.raise_error('FORBIDDEN', 'You can no longer post in the feed.'); end if;
  if v_block is not null then
    perform private.raise_error('FORBIDDEN', 'You can post again on ' || to_char(v_block at time zone 'Africa/Lagos', 'FMDD FMMonth') || '.');
  end if;
  if v_body = '' then perform private.raise_error('VALIDATION_FAILED', 'Write something first.'); end if;
  if length(v_body) > 500 then perform private.raise_error('VALIDATION_FAILED', 'Keep it to 500 characters.'); end if;
  v_problem := private.feed_text_problem(v_body);
  if v_problem is not null then perform private.raise_error('VALIDATION_FAILED', v_problem); end if;
  if private.feed_text_problem(v_profile.display_name) is not null then
    perform private.raise_error('VALIDATION_FAILED', 'Change the name on your profile to your real name before you post.');
  end if;
  if (select count(*) from private.feed_posts where author_id = u
      and (created_at at time zone 'Africa/Lagos')::date = (now() at time zone 'Africa/Lagos')::date) >= 2 then
    perform private.raise_error('RATE_LIMITED', 'You have used your two posts for today. You can post again tomorrow.');
  end if;

  -- Five good posts are earned under a name; a new name goes back to being checked.
  v_trusted := private.feed_good_posts(u) >= 5 and exists (
    select 1 from private.feed_posts where author_id = u and status = 'live' and not auto_approved and author_name = v_profile.display_name);
  insert into private.feed_posts(author_id, author_name, author_level, university_id, body, status, auto_approved, request_key, live_at)
  values (u, v_profile.display_name, v_level, v_profile.university_id, v_body, case when v_trusted then 'live' else 'waiting' end,
    v_trusted, p_request_key, case when v_trusted then now() end)
  returning * into v_post;
  return private.envelope(jsonb_build_object('id', v_post.id, 'status', v_post.status), p_request_key);
end;
$$;

create function public.delete_my_feed_post_v1(p_post_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_post private.feed_posts;
begin
  select * into v_post from private.feed_posts where id = p_post_id and author_id = u for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if v_post.status in ('hidden', 'removed') then
    perform private.raise_error('INVALID_STATE', 'An administrator is handling this post, so it cannot be deleted.');
  end if;
  if v_post.status = 'live' and private.feed_open_reports(v_post) > 0 then
    -- Deleting a reported post takes it out of the feed but does not dodge the check.
    update private.feed_posts set status = 'hidden' where id = p_post_id returning * into v_post;
  else
    update private.feed_posts set status = 'deleted', body = null where id = p_post_id returning * into v_post;
  end if;
  return private.envelope(jsonb_build_object('id', v_post.id, 'status', v_post.status));
end;
$$;

create function public.report_feed_post_v1(p_post_id uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_feed_reader(); v_post private.feed_posts;
begin
  if p_reason is null or p_reason not in ('rude','private','advert','name','off_topic') then
    perform private.raise_error('VALIDATION_FAILED', 'Choose what is wrong with the post.');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('feed-report:' || u::text, 0));
  -- The lock on the post makes the third report count once, whoever sends it.
  select * into v_post from private.feed_posts where id = p_post_id for update;
  if found and exists (select 1 from private.feed_reports where post_id = p_post_id and reporter_id = u) then
    return private.envelope(jsonb_build_object('reported', true));
  end if;
  if v_post.id is null or v_post.status <> 'live' or not (private.user_is_admin(u)
      or v_post.university_id = (select university_id from public.profiles where id = u)) then
    perform private.raise_error('NOT_FOUND', 'This post is no longer in the feed.');
  end if;
  if v_post.author_id = u then perform private.raise_error('VALIDATION_FAILED', 'You cannot report your own post.'); end if;
  if (select count(*) from private.feed_reports where reporter_id = u and created_at > now() - interval '1 day') >= 10 then
    perform private.raise_error('RATE_LIMITED', 'You have sent many reports today. Try again tomorrow.');
  end if;
  insert into private.feed_reports(post_id, reporter_id, reason, created_at) values (p_post_id, u, p_reason, clock_timestamp());
  if private.feed_open_reports(v_post) >= 3 then
    update private.feed_posts set status = 'hidden' where id = p_post_id;
  end if;
  return private.envelope(jsonb_build_object('reported', true));
end;
$$;

-- ---------------------------------------------------------------------------
-- People who check posts
-- ---------------------------------------------------------------------------
create function public.list_feed_waiting_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_admin boolean := private.user_is_admin(u);
begin
  if not private.can_check_feed(u) then perform private.raise_error('FORBIDDEN'); end if;
  return private.envelope(jsonb_build_object(
    'total', (select count(*) from private.feed_posts where status = 'waiting' and (v_admin or author_id <> u)),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'at', x.created_at, 'name', x.author_name,
        'level', x.author_level, 'department', x.department, 'author_id', x.author_id, 'avatar_path', x.avatar_path,
        'strikes', case when v_admin then private.feed_strike_count(x.author_id) end) order by x.created_at, x.id)
      from (select f.*, p.avatar_path, d.name as department from private.feed_posts f
        join public.profiles p on p.id = f.author_id left join public.departments d on d.id = p.department_id
        -- Nobody checks their own post, except an administrator.
        where f.status = 'waiting' and (v_admin or f.author_id <> u)
        order by f.created_at, f.id limit 50) x), '[]'::jsonb)));
end;
$$;

create function public.check_feed_post_v1(p_post_id uuid, p_decision text, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_user(); v_admin boolean := private.user_is_admin(u); v_post private.feed_posts; v_status text;
begin
  if not private.can_check_feed(u) then perform private.raise_error('FORBIDDEN'); end if;
  v_status := case p_decision when 'approve' then 'live' when 'refuse' then 'refused' when 'pass' then 'hidden' end;
  if v_status is null or (v_status = 'refused') <> (p_reason is not null)
    or p_reason not in ('rude','private','advert','name','off_topic') then
    perform private.raise_error('VALIDATION_FAILED', 'Choose a reason for refusing the post.');
  end if;
  select * into v_post from private.feed_posts where id = p_post_id for update;
  if not found or (v_post.author_id = u and not v_admin) then perform private.raise_error('NOT_FOUND'); end if;
  if v_post.status = v_status and u in (v_post.decided_by, v_post.passed_by) then
    return private.envelope(jsonb_build_object('id', p_post_id, 'status', v_status));
  end if;
  if v_post.status <> 'waiting' then
    perform private.raise_error('INVALID_STATE', 'Someone else has already checked this post.');
  end if;
  if v_status = 'hidden' then
    update private.feed_posts set status = 'hidden', passed_by = u, passed_at = now() where id = p_post_id;
  else
    update private.feed_posts set status = v_status, decided_by = u, decided_at = now(), reason = p_reason,
      live_at = case when v_status = 'live' then now() end where id = p_post_id;
  end if;
  perform private.audit(u, 'check_feed_post', 'feed_post', p_post_id, null, p_reason,
    jsonb_build_object('decision', p_decision, 'author_id', v_post.author_id));
  return private.envelope(jsonb_build_object('id', p_post_id, 'status', v_status));
end;
$$;

-- ---------------------------------------------------------------------------
-- Administrators
-- ---------------------------------------------------------------------------
create function public.admin_list_feed_reported_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return private.envelope(jsonb_build_object(
    'total', (select count(*) from private.feed_posts where status = 'hidden'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'at', x.created_at, 'name', x.author_name,
        'level', x.author_level, 'author_id', x.author_id, 'avatar_path', x.avatar_path,
        'strikes', private.feed_strike_count(x.author_id),
        'passed_by', (select display_name from public.profiles where id = x.passed_by),
        'reports', coalesce((select jsonb_object_agg(r.reason, r.n) from (
          select reason, count(*) as n from private.feed_reports where post_id = x.id
            and created_at > coalesce(x.reports_cleared_at, '-infinity') group by reason) r), '{}'::jsonb)) order by x.created_at, x.id)
      from (select f.*, p.avatar_path from private.feed_posts f join public.profiles p on p.id = f.author_id
        where f.status = 'hidden' order by f.created_at, f.id limit 50) x), '[]'::jsonb)));
end;
$$;

-- For the number next to Student feed in the admin menu.
create function public.admin_get_feed_counts_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin();
  return private.envelope((select jsonb_build_object('waiting', count(*) filter (where status = 'waiting'),
    'reported', count(*) filter (where status = 'hidden')) from private.feed_posts where status in ('waiting', 'hidden')));
end;
$$;

-- Keep puts a post in the feed. Remove takes it out, with or without a strike, wherever it was.
create function public.admin_decide_feed_post_v1(p_post_id uuid, p_keep boolean, p_reason text default null, p_strike boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin(); v_post private.feed_posts; v_status text;
begin
  if p_keep is null or p_strike is null or p_keep = (p_reason is not null) or (p_keep and p_strike)
    or p_reason not in ('rude','private','advert','name','off_topic') then
    perform private.raise_error('VALIDATION_FAILED', 'Choose a reason for removing the post.');
  end if;
  select * into v_post from private.feed_posts where id = p_post_id for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  v_status := case when p_keep then 'live' when v_post.live_at is null then 'refused' else 'removed' end;
  if v_post.status = v_status and v_post.decided_by = u then
    return private.envelope(jsonb_build_object('id', p_post_id, 'status', v_status));
  end if;
  if v_post.status not in ('waiting', 'hidden', 'live') then
    perform private.raise_error('INVALID_STATE', 'This post has already been dealt with.');
  end if;
  update private.feed_posts set status = v_status, decided_by = u, decided_at = now(), reason = p_reason,
    auto_approved = auto_approved and not p_keep, live_at = case when p_keep then coalesce(live_at, now()) else live_at end,
    reports_cleared_at = clock_timestamp() where id = p_post_id;
  if p_strike then
    insert into private.feed_strikes(user_id, post_id, given_by) values (v_post.author_id, p_post_id, u) on conflict (post_id) do nothing;
  end if;
  perform private.audit(u, 'decide_feed_post', 'feed_post', p_post_id, null, p_reason,
    jsonb_build_object('kept', p_keep, 'strike', p_strike, 'author_id', v_post.author_id));
  return private.envelope(jsonb_build_object('id', p_post_id, 'status', v_status));
end;
$$;

create function public.admin_get_feed_settings_v1() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s private.feed_settings;
begin
  perform private.require_admin();
  select * into s from private.feed_settings;
  return private.envelope(jsonb_build_object(
    'is_open', s.is_open, 'faculty_ids', s.faculty_ids, 'level_ids', s.level_ids, 'revision', s.revision,
    'faculties', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name, id) from public.faculties where active), '[]'::jsonb),
    'levels', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', label) order by sort_order, id) from public.levels where active), '[]'::jsonb),
    'words', coalesce((select jsonb_agg(word order by word) from private.feed_blocked_words), '[]'::jsonb),
    'approvers', coalesce((select jsonb_agg(jsonb_build_object('user_id', p.id, 'name', p.display_name, 'active', private.can_check_feed(p.id)) order by p.display_name, p.id)
      from private.feed_approvers a join public.profiles p on p.id = a.user_id), '[]'::jsonb),
    'strikes', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'user_id', p.id, 'name', p.display_name, 'at', k.created_at,
        'reason', f.reason, 'body', f.body, 'count', private.feed_strike_count(p.id)) order by k.created_at desc)
      from private.feed_strikes k join public.profiles p on p.id = k.user_id join private.feed_posts f on f.id = k.post_id
      where k.cancelled_at is null), '[]'::jsonb)));
end;
$$;

create function public.admin_set_feed_settings_v1(p_is_open boolean, p_faculty_ids uuid[], p_level_ids uuid[], p_words text[], p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin(); s private.feed_settings; v_words text[];
begin
  if p_is_open is null or p_faculty_ids is null or p_level_ids is null or p_words is null or cardinality(p_words) > 500
    or exists (select 1 from unnest(p_faculty_ids) x where not exists (select 1 from public.faculties where id = x))
    or exists (select 1 from unnest(p_level_ids) x where not exists (select 1 from public.levels where id = x)) then
    perform private.raise_error('VALIDATION_FAILED');
  end if;
  select coalesce(array_agg(distinct w), '{}') into v_words
  from (select btrim(regexp_replace(lower(x), '\s+', ' ', 'g')) as w from unnest(p_words) x) y where w <> '';
  if exists (select 1 from unnest(v_words) w where w !~ '^[a-z][a-z ]*[a-z]\*?$' or length(w) > 40) then
    perform private.raise_error('VALIDATION_FAILED', 'Blocked words can only use the letters a to z, with a star at the end if you want one.');
  end if;
  select * into s from private.feed_settings for update;
  if s.revision is distinct from p_revision then perform private.raise_error('STALE_REVISION'); end if;
  update private.feed_settings set is_open = p_is_open, faculty_ids = p_faculty_ids, level_ids = p_level_ids, revision = revision + 1;
  delete from private.feed_blocked_words where not (word = any(v_words));
  insert into private.feed_blocked_words(word) select unnest(v_words) on conflict do nothing;
  perform private.audit(u, 'set_feed_settings', 'feed_settings', null, null, null,
    jsonb_build_object('is_open', p_is_open, 'faculty_ids', to_jsonb(p_faculty_ids), 'level_ids', to_jsonb(p_level_ids)));
  return public.admin_get_feed_settings_v1();
end;
$$;

create function public.admin_set_feed_approver_v1(p_user_id uuid, p_allowed boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin();
begin
  if p_allowed is null then perform private.raise_error('VALIDATION_FAILED'); end if;
  perform 1 from public.profiles where id = p_user_id for update;
  if not found then perform private.raise_error('NOT_FOUND'); end if;
  if p_allowed then
    if not exists (select 1 from public.user_roles r join public.profiles p on p.id = r.user_id
      where r.user_id = p_user_id and r.role = 'student' and p.deactivated_at is null) then
      perform private.raise_error('VALIDATION_FAILED', 'Only an active student account can be chosen.');
    end if;
    insert into private.feed_approvers(user_id, given_by) values (p_user_id, u) on conflict do nothing;
  else
    delete from private.feed_approvers where user_id = p_user_id;
  end if;
  perform private.audit(u, 'set_feed_approver', 'profile', p_user_id, null, null, jsonb_build_object('allowed', p_allowed));
  return private.envelope(jsonb_build_object('user_id', p_user_id, 'allowed', p_allowed));
end;
$$;

create function public.admin_cancel_feed_strike_v1(p_strike_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := private.require_admin(); v_user uuid;
begin
  update private.feed_strikes set cancelled_at = now(), cancelled_by = u
  where id = p_strike_id and cancelled_at is null returning user_id into v_user;
  if v_user is not null then
    perform private.audit(u, 'cancel_feed_strike', 'profile', v_user, null, null, jsonb_build_object('strike_id', p_strike_id));
  elsif not exists (select 1 from private.feed_strikes where id = p_strike_id) then
    perform private.raise_error('NOT_FOUND');
  end if;
  return private.envelope(jsonb_build_object('cancelled', true));
end;
$$;

do $$ declare f regprocedure; begin
  foreach f in array array[
    'public.get_my_feed_v1()', 'public.list_feed_v1(timestamptz,uuid)', 'public.create_feed_post_v1(text,uuid)',
    'public.delete_my_feed_post_v1(uuid)', 'public.report_feed_post_v1(uuid,text)', 'public.list_feed_waiting_v1()',
    'public.check_feed_post_v1(uuid,text,text)', 'public.admin_list_feed_reported_v1()', 'public.admin_get_feed_counts_v1()',
    'public.admin_decide_feed_post_v1(uuid,boolean,text,boolean)', 'public.admin_get_feed_settings_v1()',
    'public.admin_set_feed_settings_v1(boolean,uuid[],uuid[],text[],integer)', 'public.admin_set_feed_approver_v1(uuid,boolean)',
    'public.admin_cancel_feed_strike_v1(uuid)']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

commit;
