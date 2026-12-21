import { projectUrl, publishableKey } from './supabase-config.js';

const key = 'hecker-analytics-consent-v3';
let choice = null;
try { choice = JSON.parse(localStorage.getItem(key)); } catch {}
if (!choice || typeof choice.allowed !== 'boolean') choice = null;
const banner = document.createElement('dialog');
banner.className = 'consent-dialog';
banner.id = 'privacy-dialog';
banner.setAttribute('aria-label', 'Privacy choices');
banner.innerHTML = `<h2>my website, I have cookies for ya!!!</h2>
  <p>Help me understand visits by allowing optional analytics: page, device, browser, display, preferences, hardware estimates, language and time-zone settings. Your choice is remembered in browser storage.</p>
  <p>After accepting, your browser may ask to share location. Coordinates can be precise; sharing them is optional.</p>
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
  const preference = (query) => typeof matchMedia === 'function' ? matchMedia(query).matches : null;
  let timezone = null;
  try { timezone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  payload.p_environment = {
    display: { screen_width: screen.width, screen_height: screen.height,
      viewport_width: innerWidth, viewport_height: innerHeight,
      pixel_ratio: devicePixelRatio, orientation: screen.orientation?.type || null },
    preferences: { color_scheme: preference('(prefers-color-scheme: dark)') ? 'dark' : preference('(prefers-color-scheme: light)') ? 'light' : 'unknown',
      reduced_motion: preference('(prefers-reduced-motion: reduce)'),
      contrast: preference('(prefers-contrast: more)') ? 'more' : preference('(prefers-contrast: less)') ? 'less' : 'no preference / unsupported' },
    hardware: { logical_processors: navigator.hardwareConcurrency ?? null, memory_gb: navigator.deviceMemory ?? null },
    locale: { language: navigator.language?.slice(0, 50) || null,
      languages: (navigator.languages || []).slice(0, 5).map(value => value.slice(0, 50)),
      timezone, utc_offset_minutes: -new Date().getTimezoneOffset() },
  };
  // Re-check consent in case it was withdrawn while awaiting location permission.
  if (!choice?.allowed) return;
  const response = await fetch(`${projectUrl}/rest/v1/rpc/record_visit_v3`, {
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
