-- Let a browser register through OneSignal as well as through standard Web Push.
-- Who may receive a notification, quiet hours, spacing and the delivery switch are unchanged:
-- private.push_control still decides, so applying this file sends nothing.
begin;

create or replace function private.valid_push_subscription(p jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(p)='object' and (
  (p->>'provider'='onesignal'
   and (p->>'subscription_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
  or (not p ? 'provider' and length(p->>'endpoint') between 20 and 2048
   and ((p->>'endpoint') ~ '^https://(fcm[.]googleapis[.]com|updates[.]push[.]services[.]mozilla[.]com|web[.]push[.]apple[.]com|[a-z0-9-]+[.]notify[.]windows[.]com)/[A-Za-z0-9_/?=&%+.:~-]+$'
     or (p->>'endpoint') ~ '^https://jmt17[.]google[.]com/fcm/send/[A-Za-z0-9_/?=&%+.:~-]+$')
   and (p->'keys'->>'p256dh') ~ '^[A-Za-z0-9_-]{87}=?$'
   and (p->'keys'->>'auth') ~ '^[A-Za-z0-9_-]{22}={0,2}$')
 ),false)
$$;
revoke all on function private.valid_push_subscription(jsonb) from public,anon,authenticated;

create or replace function public.register_push_token_v1(p_platform text,p_device_key text,p_delivery_config jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=private.require_user(); token uuid; address text; config jsonb;
begin
 if p_platform is distinct from 'web' or p_device_key is null or length(p_device_key) not between 8 and 200
 or not private.valid_push_subscription(p_delivery_config) then perform private.raise_error('VALIDATION_FAILED','Invalid browser push subscription.'); end if;
 if not private.push_allowed(u) then perform private.raise_error('FORBIDDEN','Push notifications are not enabled for this account yet.'); end if;
 -- Store only the fields delivery needs, whatever else the browser sent.
 if p_delivery_config->>'provider'='onesignal' then
  address:=p_delivery_config->>'subscription_id';
  config:=jsonb_build_object('provider','onesignal','subscription_id',address);
 else
  address:=p_delivery_config->>'endpoint';
  config:=jsonb_build_object('endpoint',address,'keys',p_delivery_config->'keys');
 end if;
 -- Serialize registrations for the address; one browser subscription has one current owner.
 perform pg_advisory_xact_lock(hashtextextended(address,0));
 update public.push_tokens set revoked_at=now(),delivery_config='{}',updated_at=now()
 where platform='web' and coalesce(delivery_config->>'subscription_id',delivery_config->>'endpoint')=address and (user_id<>u or device_key<>p_device_key);
 insert into public.push_tokens(user_id,platform,device_key,delivery_config,consented_at)
 values(u,'web',p_device_key,config,now())
 on conflict(user_id,platform,device_key) do update set delivery_config=excluded.delivery_config,revoked_at=null,consented_at=now(),updated_at=now()
 returning id into token;
 insert into private.notification_preferences(user_id) values(u) on conflict do nothing;
 return private.envelope(jsonb_build_object('push_token_id',token));
end $$;

commit;
