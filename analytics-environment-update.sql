-- Run after analytics-device-update.sql. Existing records and policies are preserved.
begin;
alter table public.visitor_events add column if not exists environment jsonb
  check (jsonb_typeof(environment) = 'object' and octet_length(environment::text) <= 4096);
create or replace function public.record_visit_v3(p_page text, p_device text, p_browser text,
  p_latitude double precision default null, p_longitude double precision default null,
  p_accuracy_m double precision default null, p_model text default null, p_os text default null,
  p_environment jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_page is null or p_page not in ('/', '/index.html', '/whoami.html', '/gallery.html') or
     p_device is null or p_device not in ('mobile', 'tablet', 'desktop') or
     p_browser is null or p_browser not in ('Chrome', 'Firefox', 'Safari', 'Edge', 'Other') then
    raise exception 'Invalid metadata';
  end if;
  if p_environment is null or jsonb_typeof(p_environment) <> 'object' or octet_length(p_environment::text) > 4096 then
    raise exception 'Invalid environment';
  end if;
  if (p_environment - array['display','preferences','hardware','locale']::text[]) <> '{}'::jsonb then
    raise exception 'Unknown environment field';
  end if;
  insert into public.visitor_events(page,device,browser,latitude,longitude,accuracy_m,device_model,os,environment,consent_version)
  values(p_page,p_device,p_browser,p_latitude,p_longitude,p_accuracy_m,p_model,p_os,p_environment,'3');
end;
$$;
revoke all on function public.record_visit_v3(text,text,text,double precision,double precision,double precision,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.record_visit_v3(text,text,text,double precision,double precision,double precision,text,text,jsonb) to anon;
commit;
