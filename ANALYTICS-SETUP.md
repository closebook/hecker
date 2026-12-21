# Activate analytics

## Environment fields update

For an existing installation, run `analytics-environment-update.sql` after the device update, then deploy `analytics.js`, `admin.js`, `admin.html`, `privacy.html`, and `terms.html`. It adds display, preferences, hardware estimates, and language/time-zone settings. Consent is requested again using version 3. Existing records remain intact and show blanks for missing environment data. This SQL does not need the original setup to be rerun.

1. In the project's Supabase SQL Editor, run `analytics-setup.sql` once. No visitor data has been collected by this setup.
   Then run `analytics-device-update.sql` to add optional model and operating-system fields. For existing installations, run only this update file. Existing records will show blanks for the new fields. Updated clients ask for consent again before collecting the expanded metadata.
2. In Authentication > Users, create your admin user with an email and password. Keep the password private. Copy the user's UUID.
3. Run this separately in the SQL Editor, replacing the placeholder:

```sql
insert into public.analytics_admins(user_id) values ('YOUR-USER-UUID');
```

4. Deploy the updated HTML/CSS and all new JS files, `admin.html`, and `privacy.html` to Vercel. Open `/admin.html` and sign in. Admin sessions are kept in memory; refreshing requires signing in again.
5. Check that Decline sends no `record_visit` request, Accept initiates the browser location request and then sends a visit, and location denial still allows metadata submission. Check that a signed-out request cannot read `visitor_events` and a non-admin account cannot see records.
6. In Supabase Cron, schedule the following SQL daily if you want automatic 30-day retention. Until then use the dashboard's delete-old button. Update privacy wording if changing the retention policy.

```sql
delete from public.visitor_events where created_at < now() - interval '30 days';
```

## Scope and limitations

Analytics start only after opt-in. Local storage remembers that choice; no tracking cookie or persistent visitor ID is created. Location is requested after explicitly accepting analytics, never automatically on subsequent page loads. A browser can remember location permission, so it may not show a prompt again. Browser/device classification is approximate. Records are untrusted client submissions and are not unique-person counts.

The public RPC only accepts bounded fields, but it is not a spam prevention system. Before promoting the site heavily, put ingestion behind a rate-limited server endpoint or add a verified challenge. A publishable key is public by design and cannot prevent fake submissions. RLS protects reads/deletes and only the allow-listed admin users can access records. Never add a secret/service-role key to frontend files.

The existing Hits Counter remains separate. Consent to site analytics does not authorize training AI models with visitor records.
