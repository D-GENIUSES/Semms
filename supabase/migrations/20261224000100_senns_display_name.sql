-- Show the Senns name in notifications, and in the text that database functions produce.
alter table public.notifications alter column title set default 'Senns';
update public.notifications
set title = regexp_replace(title, '^(ScholAu|Semms)', 'Senns')
where title in ('ScholAu', 'ScholAu · Course updates', 'Semms', 'Semms · Course updates');

-- Retain the deployed function signatures, grants and business logic.
do $rename$
declare
  definition text;
begin
  for definition in
    select pg_get_functiondef(p.oid)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' and p.prokind = 'f'
      and p.proname in ('require_user', 'award_points', 'notification_event', 'raise_error')
  loop
    if strpos(definition, 'Semms') > 0 then
      execute replace(definition, 'Semms', 'Senns');
    end if;
  end loop;
end
$rename$;
