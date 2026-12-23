-- Update existing installations as well as the defaults used by new ones.
alter table public.notifications alter column title set default 'Semms';
update public.notifications
set title = replace(title, 'ScholAu', 'Semms')
where title in ('ScholAu', 'ScholAu · Course updates');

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
    if strpos(definition, 'ScholAu') > 0 then
      execute replace(definition, 'ScholAu', 'Semms');
    end if;
  end loop;
end
$rename$;
