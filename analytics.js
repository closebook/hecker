import { projectUrl, publishableKey } from './supabase-config.js';

const key = 'hecker-analytics-consent-v2';
let choice = null;
try { choice = JSON.parse(localStorage.getItem(key)); } catch {}
if (!choice || typeof choice.allowed !== 'boolean') choice = null;
const banner = document.createElement('dialog');
banner.className = 'consent-dialog';
banner.id = 'privacy-dialog';
banner.setAttribute('aria-label', 'Privacy choices');
banner.innerHTML = `<h2>my website, your choice.</h2>
  <p>Allow optional analytics of page visits, browser, operating system and device model (when available)? I remember your choice in your browser.</p>
  <p>After accepting, your browser will ask to share your location. Sharing may provide precise coordinates and is optional — you can deny it and still use the website.</p>
  <p>Read my <a href="terms.html">Terms &amp; Conditions</a> and <a href="privacy.html">privacy details</a>.</p>
  <div><button type="button" data-choice="allow">Accept analytics</button><button type="button" data-choice="decline">Decline</button></div>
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
  let model = null;
  let os = navigator.userAgentData?.platform || (/iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown');
  try {
    if (navigator.userAgentData?.getHighEntropyValues) {
      const hints = await Promise.race([
        navigator.userAgentData.getHighEntropyValues(['model']),
        new Promise(resolve => setTimeout(() => resolve({}), 1500)),
      ]);
      model = hints.model?.trim() || null;
    }
  } catch { /* Model access is optional and unavailable on many browsers. */ }
  Object.assign(payload, { p_model: model?.slice(0, 100) || null, p_os: os.slice(0, 50) });
  // Re-check consent in case it was withdrawn while awaiting location permission.
  if (!choice?.allowed) return;
  const response = await fetch(`${projectUrl}/rest/v1/rpc/record_visit_v2`, {
    method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error('Analytics not configured');
}
banner.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', async () => {
  choice = { allowed: button.dataset.choice === 'allow' };
  try { localStorage.setItem(key, JSON.stringify(choice)); } catch {}
  banner.close();
  if (choice.allowed) recordVisit(true).catch(() => {});
}));
// Ask for location only after an explicit acceptance, never on return page loads.
if (choice?.allowed) recordVisit().catch(() => {});
