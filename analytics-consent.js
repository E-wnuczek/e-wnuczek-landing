/* E-Wnuczek: anonimowe statystyki strony bez ciasteczek (PostHog, region UE).
   Nic nie jest zapisywane w przeglądarce odwiedzającego: brak ciasteczek, brak localStorage,
   brak identyfikatora. PostHog liczy unikalne wizyty z dziennie zmienianego skrótu
   (tryb „cookieless”, musi być włączony w PostHog: Settings > Project > Web analytics).
   Wyjątek: przeglądarka właściciela/testera może się wykluczyć, wchodząc na
   https://ewnuczek.pl/?test=1 (wyłączenie: ?test=0) — zapisuje to tylko jego wybór. */
(function () {
  'use strict';
  if (!['ewnuczek.pl', 'www.ewnuczek.pl'].includes(location.hostname)) return;
  const T = 'ewnuczek_analytics_internal_v1';
  try {
    const q = new URLSearchParams(location.search).get('test');
    if (q === '1') localStorage.setItem(T, '1');
    if (q === '0') localStorage.removeItem(T);
  } catch {}
  let internal = false;
  try { internal = localStorage.getItem(T) === '1'; } catch {}
  if (internal) return;

  function deviceProperties() {
    const ua = navigator.userAgent;
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Macintosh/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Other';
    const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other';
    const type = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'Tablet' : /Mobile|iPhone|iPod/i.test(ua) ? 'Mobile' : 'Desktop';
    return { $os: os, $browser: browser, $device_type: type };
  }

  function send(event, toApp) {
    if (!['$pageview', 'landing_app_click'].includes(event)) return;
    try {
      let referring = 'direct';
      try { if (document.referrer) referring = new URL(document.referrer).hostname; } catch {}
      const properties = {
        distinct_id: '$posthog_cookieless', $cookieless_mode: true,
        $process_person_profile: false,
        $current_url: 'https://ewnuczek.pl/', $pathname: '/',
        $host: location.hostname, surface: 'landing', referring_domain: referring,
        analytics_version: 3, is_internal: false,
        ...deviceProperties()
      };
      if (toApp) properties.destination = 'app.ewnuczek.pl';
      fetch('https://eu.i.posthog.com/i/v0/e/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        body: JSON.stringify({ api_key: 'phc_oEmSSQGJZzVYwn3iCeu2wZJySnNQhw2eomRZqw2Pera3', event, properties, timestamp: new Date().toISOString() })
      }).catch(() => {});
    } catch {}
  }

  // Sprzątanie po starej wersji z banerem zgody (identyfikator i zapisana zgoda).
  try {
    localStorage.removeItem('ewnuczek_analytics_visitor_v1');
    localStorage.removeItem('ewnuczek_analytics_consent_v2');
  } catch {}

  send('$pageview');
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    try { const u = new URL(a.href, location.href); if (u.hostname === 'app.ewnuczek.pl') send('landing_app_click', true); } catch {}
  });
})();
