import { projectUrl, publishableKey } from './supabase-config.js';

const key = 'hecker-analytics-consent-v1';
let choice = null;
try { choice = JSON.parse(localStorage.getItem(key)); } catch {}
if (!choice || typeof choice.allowed !== 'boolean') choice = null;
const banner = document.createElement('dialog');
banner.className = 'consent-dialog';
banner.id = 'privacy-dialog';
banner.setAttribute('aria-label', 'Privacy choices');
banner.innerHTML = `<h2>my website, your choice.</h2>
  <p>Allow me to store this page visit, device category and browser in my private Supabase dashboard for site analytics. No names or persistent visitor IDs. You can use the website without accepting.</p>
  <label><input type="checkbox" id="share-location"> Also share my location coordinates and accuracy for this visit. My browser will ask permission.</label>
  <p>Location is optional and may be precise. This permission does not authorize AI training. <a href="privacy.html">Privacy details</a></p>
  <div><button type="button" data-choice="allow">Allow selected</button><button type="button" data-choice="decline">Decline analytics</button></div>
  <p class="privacy-status" role="status"></p>`;
document.body.append(banner);
const settings = document.createElement('button');
settings.type = 'button'; settings.className = 'privacy-settings'; settings.textContent = 'privacy choices';
settings.setAttribute('aria-haspopup', 'dialog');
settings.setAttribute('aria-controls', banner.id);
document.querySelector('footer')?.append(settings);
function openPrivacyChoices() {
  if (!banner.open) banner.showModal();
  banner.querySelector('[data-choice="allow"]').focus();
}
settings.addEventListener('click', openPrivacyChoices);
banner.addEventListener('close', () => settings.focus());
if (!choice) openPrivacyChoices();

async function recordVisit(withLocation = false) {
  const ua = navigator.userAgent;
  const payload = {
    p_page: location.pathname,
    p_device: /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android/i.test(ua) ? 'mobile' : 'desktop',
    p_browser: /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other',
  };
  if (withLocation && navigator.geolocation) {
    const position = await new Promise(resolve => navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }));
    if (position) Object.assign(payload, { p_latitude: position.coords.latitude, p_longitude: position.coords.longitude, p_accuracy_m: position.coords.accuracy });
  }
  // Re-check consent in case it was withdrawn while awaiting location permission.
  if (!choice?.allowed) return;
  const response = await fetch(`${projectUrl}/rest/v1/rpc/record_visit`, {
    method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error('Analytics not configured');
}
banner.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', async () => {
  choice = { allowed: button.dataset.choice === 'allow' };
  try { localStorage.setItem(key, JSON.stringify(choice)); } catch {}
  banner.close();
  const share = banner.querySelector('#share-location').checked;
  banner.querySelector('#share-location').checked = false;
  if (choice.allowed) recordVisit(share).catch(() => {});
}));
// Location is requested only from an explicit checkbox selection, never on return visits.
if (choice?.allowed) recordVisit().catch(() => {});
