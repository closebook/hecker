import { projectUrl, publishableKey } from './supabase-config.js';
const login = document.querySelector('#admin-login');
const panel = document.querySelector('#admin-data');
const status = document.querySelector('#admin-status');
const tableRegion = document.querySelector('.admin-table');
tableRegion.tabIndex = 0;
tableRegion.setAttribute('role', 'region');
tableRegion.setAttribute('aria-label', 'Visitor analytics, scroll horizontally to view all columns');
let token = null;
for (const label of ['Display', 'Preferences', 'Hardware estimates', 'Language / region settings']) {
  const heading = document.createElement('th'); heading.textContent = label;
  document.querySelector('thead tr').append(heading);
}
async function request(path, options = {}) {
  const response = await fetch(projectUrl + path, { ...options, headers: { apikey: publishableKey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  if (!response.ok) throw new Error('Request failed. Check login, admin access, and database setup.');
  return response.status === 204 ? null : response.json();
}
async function refresh() {
  const admins = await request('/rest/v1/analytics_admins?select=user_id&limit=1');
  if (!admins.length) throw new Error('This account has no administrator access.');
  const rows = await request('/rest/v1/visitor_events?select=created_at,page,device,device_model,os,browser,latitude,longitude,accuracy_m,environment&order=created_at.desc&limit=100');
  const tbody = document.querySelector('tbody'); tbody.replaceChildren();
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const key of ['created_at','page','device','device_model','os','browser','latitude','longitude','accuracy_m']) {
      const td = document.createElement('td'); td.textContent = key === 'created_at' ? new Date(row[key]).toLocaleString() : row[key] ?? '—'; tr.append(td);
    }
    for (const group of ['display', 'preferences', 'hardware', 'locale']) {
      const td = document.createElement('td');
      const details = row.environment?.[group];
      if (details && typeof details === 'object' && !Array.isArray(details)) {
        for (const [label, value] of Object.entries(details)) {
          const line = document.createElement('div');
          line.textContent = `${label.replaceAll('_', ' ')}: ${value == null ? 'unavailable' : Array.isArray(value) ? value.join(', ') : String(value)}`;
          td.append(line);
        }
      } else td.textContent = '—';
      tr.append(td);
    }
    tbody.append(tr);
  }
  status.textContent = `${rows.length} recent visits loaded.`;
}
login.addEventListener('submit', async event => {
  event.preventDefault(); status.textContent = 'Signing in…';
  try {
    const values = new FormData(login);
    const session = await request('/auth/v1/token?grant_type=password', { method:'POST', body:JSON.stringify({ email:values.get('email'), password:values.get('password') }) });
    token = session.access_token;
    await refresh(); login.reset(); login.hidden = true; panel.hidden = false;
  } catch (error) { token = null; status.textContent = error.message; }
});
document.querySelector('#refresh').onclick = () => refresh().catch(error => { status.textContent = error.message; });
document.querySelector('#logout').onclick = async () => {
  try { await request('/auth/v1/logout', { method:'POST' }); } catch {}
  token = null; panel.hidden = true; login.hidden = false; document.querySelector('tbody').replaceChildren(); status.textContent = 'Signed out.';
};
document.querySelector('#delete-old').onclick = async () => {
  try {
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    await request(`/rest/v1/visitor_events?created_at=lt.${encodeURIComponent(cutoff)}`, { method:'DELETE' }); await refresh();
  } catch (error) { status.textContent = error.message; }
};
