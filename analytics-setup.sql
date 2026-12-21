-- Run in the Supabase SQL Editor. Visitor data is private by default.
begin;
create table public.analytics_admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.visitor_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  page text not null check (page in ('/', '/index.html', '/whoami.html', '/gallery.html')),
  device text not null check (device in ('mobile', 'tablet', 'desktop')),
  browser text not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m >= 0),
  consent_version text not null default '1',
  check ((latitude is null and longitude is null and accuracy_m is null) or
         (latitude is not null and longitude is not null and accuracy_m is not null))
);
create index on public.visitor_events (created_at desc);
alter table public.analytics_admins enable row level security;
alter table public.visitor_events enable row level security;
revoke all on public.analytics_admins, public.visitor_events from anon, authenticated;
grant select on public.analytics_admins to authenticated;
grant select, delete on public.visitor_events to authenticated;
create policy "Admin can check own access" on public.analytics_admins for select to authenticated using (user_id = (select auth.uid()));
create policy "Admins read events" on public.visitor_events for select to authenticated using (exists (select 1 from public.analytics_admins where user_id = (select auth.uid())));
create policy "Admins delete events" on public.visitor_events for delete to authenticated using (exists (select 1 from public.analytics_admins where user_id = (select auth.uid())));

-- Public ingestion accepts only bounded metadata, never arbitrary table writes.
create function public.record_visit(p_page text, p_device text, p_browser text,
  p_latitude double precision default null, p_longitude double precision default null,
  p_accuracy_m double precision default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_page not in ('/', '/index.html', '/whoami.html', '/gallery.html') or
     p_device not in ('mobile', 'tablet', 'desktop') or
     p_browser not in ('Chrome', 'Firefox', 'Safari', 'Edge', 'Other') then
    raise exception 'Invalid metadata';
  end if;
  insert into public.visitor_events(page, device, browser, latitude, longitude, accuracy_m)
  values(p_page, p_device, p_browser, p_latitude, p_longitude, p_accuracy_m);
end;
$$;
revoke all on function public.record_visit(text,text,text,double precision,double precision,double precision) from public, anon, authenticated;
grant execute on function public.record_visit(text,text,text,double precision,double precision,double precision) to anon;
commit;

-- After creating your admin user in Authentication > Users, run separately:
-- insert into public.analytics_admins(user_id) values ('YOUR-USER-UUID');
-- Retention: run regularly (or schedule with Supabase Cron):
-- delete from public.visitor_events where created_at < now() - interval '30 days';
