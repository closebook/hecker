-- Run once AFTER analytics-setup.sql. Keeps existing records and admin access.
begin;
alter table public.visitor_events add column if not exists device_model text check (length(device_model) <= 100);
alter table public.visitor_events add column if not exists os text check (length(os) <= 50);
create or replace function public.record_visit_v2(p_page text, p_device text, p_browser text,
  p_latitude double precision default null, p_longitude double precision default null,
  p_accuracy_m double precision default null, p_model text default null, p_os text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_page is null or p_page not in ('/', '/index.html', '/whoami.html', '/gallery.html') or
     p_device is null or p_device not in ('mobile', 'tablet', 'desktop') or
     p_browser is null or p_browser not in ('Chrome', 'Firefox', 'Safari', 'Edge', 'Other') then
    raise exception 'Invalid metadata';
  end if;
  insert into public.visitor_events(page,device,browser,latitude,longitude,accuracy_m,device_model,os,consent_version)
  values(p_page,p_device,p_browser,p_latitude,p_longitude,p_accuracy_m,p_model,p_os,'2');
end;
$$;
revoke all on function public.record_visit_v2(text,text,text,double precision,double precision,double precision,text,text) from public,anon,authenticated;
grant execute on function public.record_visit_v2(text,text,text,double precision,double precision,double precision,text,text) to anon;
commit;
