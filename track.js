/* Swiftly Auto: where did this visitor come from?
   1. Remembers the campaign link or site that sent them (in this browser only, 30 days), so a demo
      request made later, or from another page of this site, still knows its source.
   2. Adds 1 to a daily count per source. Nothing about the visitor is sent: no id, no cookie.
   The key below is the public one. It can add a demo request or a visit count; it can't read leads. */
(() => {
  const HUB = 'https://evgolfjrfboqgntnntqf.supabase.co', KEY = 'sb_publishable_VdNQ0CAIWis7Ro0IUr2Xag_8NejB0NM';
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const DAYS = 30 * 864e5, q = new URLSearchParams(location.search), now = Date.now();
  const read = (s, k) => { try { return JSON.parse(window[s].getItem(k) || 'null'); } catch (e) { return null; } };
  const write = (s, k, v) => { try { window[s].setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* this visit */
  const t = { landing_page: location.origin + location.pathname, first_seen_ms: now, saved_ms: now };
  UTM.forEach(k => { const v = (q.get(k) || '').trim().slice(0, 120); if (v) t[k] = v; });
  if (!t.utm_source && q.get('src')) t.utm_source = q.get('src').trim().slice(0, 120);
  if (q.has('gclid')) t.click_id = 'gclid'; else if (q.has('fbclid')) t.click_id = 'fbclid';
  try {
    const r = new URL(document.referrer);
    // our own pages and the app aren't a "source"
    if (/^https?:$/.test(r.protocol) && r.origin !== location.origin && r.hostname !== '4238582.github.io' && !/(^|\.)swiftlyauto\.com$/.test(r.hostname)) t.referrer = r.origin + r.pathname;
  } catch (e) {}

  /* A campaign link always wins. A bare fbclid/gclid (Facebook adds one to every link) never wipes a
     campaign. Another site only counts if we had nothing better. */
  let kept = read('localStorage', 'swiftly-touch');
  if (!kept || typeof kept !== 'object' || !(now - kept.saved_ms < DAYS)) kept = null;
  const keptTagged = kept && (kept.utm_source || kept.click_id);
  if (!kept || t.utm_source || (t.click_id && !kept.utm_source) || (t.referrer && !keptTagged && !kept.referrer)) {
    if (kept) t.first_seen_ms = kept.first_seen_ms; // a newer link changes the source, not when we first met
    kept = t; write('localStorage', 'swiftly-touch', kept);
  }

  /* opened from inside the app or the extension */
  const from = q.get('from');
  if (from === 'app' || from === 'extension') write('sessionStorage', 'swiftly-entry', from);

  window.SwiftlyTrack = {
    touch: () => ({ ...kept, entry: read('sessionStorage', 'swiftly-entry') || 'website' }),
    rpc: (fn, p, opts) => fetch(`${HUB}/rest/v1/rpc/${fn}`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p }), ...opts,
    }),
  };

  /* one count per browser session, real site only */
  if (/(^|\.)swiftlyauto\.com$/.test(location.hostname) && !navigator.webdriver && !read('sessionStorage', 'swiftly-counted')) {
    write('sessionStorage', 'swiftly-counted', 1);
    const { utm_source, utm_medium, utm_campaign, click_id, referrer } = t;
    window.SwiftlyTrack.rpc('log_visit', { utm_source, utm_medium, utm_campaign, click_id, referrer }, { keepalive: true }).catch(() => {});
  }
})();
