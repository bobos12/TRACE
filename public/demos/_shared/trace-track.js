/*
 * TRACE visitor tracking — every step a visitor takes on trace-studio.tech and
 * in the demos, batched to /api/demo-events (same origin), which stores it for
 * the private dashboard (/admin) and forwards it to the campaign tool. The site
 * layout loads it on every page; the static demos load it themselves:
 *
 *   <script src="/demos/_shared/trace-track.js" data-site="Ellison & Reyes"></script>
 *
 * Who: the campaign link's recipient id (?rid= — also r, cid, recipient,
 * contact_id) is kept in localStorage, so every later page and demo on this
 * site is tied to that recipient. A random visitor id and a 30-minute session
 * id cover everyone else.
 *
 * What, automatically: session_start, page_view, page_leave (active time and
 * scroll depth), scroll_depth (25/50/75/90/100), section (seconds each section
 * was on screen), click (every click, with its position for the heatmap, and
 * dead and rage clicks flagged), copy, js_error, perf (load, LCP, CLS),
 * form_start, field_done (the field's label only — never its value),
 * form_submit, form_abandon. Pages add their own: traceTrack('video_progress',
 * {...}), traceTrack.identify({ name, email, phone }) once a visitor submits them.
 * Card, bank, PIN and password fields are never read.
 *
 * Not tracked: bots and automated browsers, the owner (/admin sets
 * localStorage trace_optout), and pages opened with ?__notrack (the
 * dashboard's heatmap preview).
 *
 * The event format is documented in docs/tracking-events.md.
 */
(function () {
  if (window.traceTrack) return;
  var me = document.currentScript;
  var SITE = (me && me.dataset.site) || '';
  var ENDPOINT = '/api/demo-events';

  var store = {
    get: function (s, k) { try { return window[s].getItem(k); } catch { return null; } },
    set: function (s, k, v) { try { window[s].setItem(k, v); } catch {} },
  };
  var uid = function () {
    return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 20);
  };

  // Recipient, visitor, session.
  var params = new URLSearchParams(location.search);
  var rid = ['rid', 'r', 'cid', 'recipient', 'contact_id'].map(function (k) { return params.get(k); }).filter(Boolean)[0];
  if (rid) store.set('localStorage', 'trace_rid', rid.slice(0, 120));
  rid = store.get('localStorage', 'trace_rid') || undefined;

  // Not counted: robots, automated browsers, the owner, the dashboard's preview.
  var off = navigator.webdriver
    || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit/i.test(navigator.userAgent)
    || store.get('localStorage', 'trace_optout') === '1'
    || params.has('__notrack');
  if (off) {
    var noop = function () {};
    noop.identify = noop; noop.flush = noop; noop.rid = function () { return rid; };
    window.traceTrack = noop;
    return;
  }

  var utm = {};
  params.forEach(function (v, k) { if (/^utm_/.test(k)) utm[k] = v.slice(0, 200); });
  ['gclid', 'fbclid', 'msclkid', 'li_fat_id'].forEach(function (k) { if (params.get(k)) utm.click_id = k; });
  if (Object.keys(utm).length) store.set('sessionStorage', 'trace_utm', JSON.stringify(utm));
  try { utm = JSON.parse(store.get('sessionStorage', 'trace_utm') || '{}'); } catch { utm = {}; }

  var vid = store.get('localStorage', 'trace_vid');
  var returning = !!vid;
  if (!vid) { vid = uid(); store.set('localStorage', 'trace_vid', vid); }

  var now = Date.now();
  var sid = store.get('sessionStorage', 'trace_sid');
  var last = +(store.get('localStorage', 'trace_last') || 0);
  var fresh = !sid || now - last > 30 * 60 * 1000;
  if (fresh) {
    sid = uid();
    store.set('sessionStorage', 'trace_sid', sid);
    store.set('sessionStorage', 'trace_landing', location.href);
    store.set('sessionStorage', 'trace_ref', document.referrer || '');
  }
  store.set('localStorage', 'trace_last', String(now));

  var identity;
  try { identity = JSON.parse(store.get('localStorage', 'trace_identity') || 'null') || undefined; } catch {}

  // Which part of the site: a page can name itself (data-track-site), the
  // static demos name themselves on the script tag, everything else is the site.
  function siteName() {
    var el = document.querySelector('[data-track-site]');
    return (el && el.getAttribute('data-track-site')) || SITE || 'Website';
  }

  // Queue and send.
  var queue = [];
  var timer = null;
  // The page: its path, plus a hash route (#/pay) only when the path doesn't already name it.
  var pageKey = function () {
    var path = location.pathname.replace(/\/+$/, '') || '/';
    var h = location.hash.indexOf('#/') === 0 ? location.hash.slice(2).split('?')[0] : '';
    return (h && !path.endsWith('/' + h) ? path + '#/' + h : path).slice(0, 120);
  };

  // leaving: the page is going away, so hand the batch to sendBeacon, which
  // the browser delivers even after the page has unloaded.
  function flush(leaving) {
    clearTimeout(timer); timer = null;
    if (!queue.length) return;
    var events = queue.splice(0, 60);
    var body = JSON.stringify({
      vid: vid, sid: sid, rid: rid, identity: identity,
      ctx: {
        landing: (store.get('sessionStorage', 'trace_landing') || location.href).slice(0, 500),
        referrer: (store.get('sessionStorage', 'trace_ref') || document.referrer || '').slice(0, 500),
        utm: utm, screen: screen.width + 'x' + screen.height, lang: navigator.language,
        viewport: innerWidth + 'x' + innerHeight, tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 40),
        returning: returning,
      },
      events: events,
    });
    var sent = false;
    if (leaving && navigator.sendBeacon) {
      try { sent = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' })); } catch {}
    }
    if (!sent) {
      try {
        fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
      } catch {}
    }
    if (queue.length) flush(leaving);
  }

  function track(type, data, page) {
    store.set('localStorage', 'trace_last', String(Date.now()));
    var clean = {};
    Object.keys(data || {}).forEach(function (k) {
      var v = data[k];
      if (v === undefined) return;
      clean[k.slice(0, 60)] = typeof v === 'string' ? v.slice(0, 2000) : v;
    });
    queue.push({ type: String(type).slice(0, 40), at: new Date().toISOString(), site: siteName(), page: (page || pageKey()), data: clean });
    if (queue.length >= 20) flush(); else if (!timer) timer = setTimeout(flush, 4000);
  }

  track.identify = function (who) {
    identity = identity || {};
    ['name', 'email', 'phone'].forEach(function (k) { if (who && who[k]) identity[k] = String(who[k]).slice(0, 160); });
    store.set('localStorage', 'trace_identity', JSON.stringify(identity));
    track('identify', { name: identity.name, email: identity.email, phone: identity.phone });
  };
  track.rid = function () { return rid; };
  track.flush = flush;
  window.traceTrack = track;

  // Ties Microsoft Clarity's recordings to this visitor (filter by custom user id = vid).
  function tagClarity() {
    if (typeof window.clarity !== 'function') return;
    try {
      window.clarity('identify', vid, sid, current || undefined);
      if (rid) window.clarity('set', 'rid', rid);
    } catch {}
  }

  // Session and pages.
  if (fresh) track('session_start', { landing: location.href.slice(0, 500), referrer: (document.referrer || '').slice(0, 500), recipient: rid || null, returning: returning });

  var current = null, since = 0, active = 0, maxScroll = 0, visibleSince = Date.now(), marks = {};
  var forms = [], errors = 0;

  function docHeight() { return Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0); }
  function scrollPct() {
    var h = docHeight() - innerHeight;
    return h > 0 ? Math.min(100, Math.round((scrollY / h) * 100)) : 100;
  }
  function onScroll() {
    var p = scrollPct();
    if (p > maxScroll) maxScroll = p;
    [25, 50, 75, 90, 100].forEach(function (m) {
      if (maxScroll >= m && !marks[m]) { marks[m] = 1; track('scroll_depth', { percent: m }); }
    });
  }

  // Sections: how long each one was really on screen (at least half the
  // viewport, or half the section, while the tab was visible).
  var sections = [], io = null, ticker = null;
  function sectionName(el, i) {
    var h = el.querySelector('h1, h2, h3');
    var t = (el.getAttribute('aria-label') || (h && h.textContent) || el.id || '').replace(/\s+/g, ' ').trim();
    return ((i + 1 < 10 ? '0' : '') + (i + 1) + ' · ' + (t || 'Section')).slice(0, 80);
  }
  function scanSections() {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    var els = [].slice.call(document.querySelectorAll('main section, body > section, [data-track-section]'))
      .filter(function (el) { return !el.parentElement.closest('section'); });
    var prev = {};
    sections.forEach(function (s) { prev[s.name] = s; });
    sections = els.map(function (el, i) {
      var name = el.getAttribute('data-track-section') || sectionName(el, i);
      var old = prev[name];
      return { el: el, name: name, index: i + 1, ms: old ? old.ms : 0, seen: old ? old.seen : false, on: false };
    });
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var s = sections.filter(function (x) { return x.el === en.target; })[0];
        if (!s) return;
        s.on = en.isIntersecting && (en.intersectionRatio >= 0.5 || en.intersectionRect.height >= innerHeight * 0.5);
        if (s.on) s.seen = true;
      });
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach(function (s) { io.observe(s.el); });
    if (!ticker) ticker = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      sections.forEach(function (s) { if (s.on) s.ms += 500; });
    }, 500);
  }

  function leave() {
    if (!current) return;
    if (document.visibilityState === 'visible') active += Date.now() - visibleSince;
    track('page_leave', { active_seconds: Math.round(active / 1000), total_seconds: Math.round((Date.now() - since) / 1000), max_scroll: maxScroll, doc_height: docHeight() }, current);
    sections.forEach(function (s) {
      if (s.seen) track('section', { section: s.name, index: s.index, seconds: Math.round(s.ms / 1000) }, current);
    });
    forms.forEach(function (f) {
      if (!f.submitted) track('form_abandon', { form: f.name, last_field: f.last || null, fields_done: f.count }, current);
    });
    sections = []; forms = [];
    if (io) io.disconnect();
  }
  function view() {
    var key = pageKey();
    if (key === current) return;
    leave();
    current = key; since = Date.now(); active = 0; maxScroll = 0; marks = {}; visibleSince = Date.now(); errors = 0;
    track('page_view', { title: document.title.slice(0, 160), url: location.href.slice(0, 500), viewport: innerWidth + 'x' + innerHeight }, key);
    onScroll();
    setTimeout(scanSections, 400);
    setTimeout(scanSections, 2000);
    setTimeout(tagClarity, 1500);
  }
  ['pushState', 'replaceState'].forEach(function (m) {
    var orig = history[m];
    history[m] = function () { var r = orig.apply(this, arguments); setTimeout(view, 150); return r; };
  });
  addEventListener('popstate', function () { setTimeout(view, 150); });
  addEventListener('hashchange', function () { setTimeout(view, 150); });
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { active += Date.now() - visibleSince; track('tab_hidden', {}); flush(true); }
    else { visibleSince = Date.now(); track('tab_visible', {}); }
  });
  addEventListener('pagehide', function () { leave(); current = null; flush(true); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', view); else view();

  // Speed, as this visitor felt it.
  try {
    var lcp = 0, cls = 0;
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { lcp = e.startTime; }); }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (!e.hadRecentInput) cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true });
    addEventListener('load', function () {
      setTimeout(function () {
        var n = performance.getEntriesByType('navigation')[0] || {};
        track('perf', {
          ttfb_ms: Math.round(n.responseStart || 0), dom_ms: Math.round(n.domContentLoadedEventEnd || 0),
          load_ms: Math.round(n.loadEventEnd || 0), lcp_ms: Math.round(lcp), cls: Math.round(cls * 1000) / 1000,
          connection: (navigator.connection && navigator.connection.effectiveType) || undefined,
        });
      }, 4000);
    });
  } catch {}

  // Broken things visitors hit.
  addEventListener('error', function (e) {
    if (errors++ >= 5 || !e.message) return;
    track('js_error', { message: String(e.message).slice(0, 300), source: String(e.filename || '').slice(0, 200), line: e.lineno || 0 });
  });

  // Clicks: every click, where it landed (for the heatmap), what it was.
  var BOOKING = /cal\.com|calendly|\/contact(\b|$)/i;
  var INTERACTIVE = 'a[href], button, [role="button"], [data-track], input, select, textarea, label, summary, [onclick], [tabindex]:not([tabindex="-1"])';
  function labelOf(el) {
    return (el.getAttribute('aria-label') || el.innerText || el.value || el.title || el.alt || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  }
  function selectorOf(el) {
    var parts = [];
    for (var i = 0; el && el.nodeType === 1 && i < 3; i++, el = el.parentElement) {
      var p = el.tagName.toLowerCase();
      if (el.id) { parts.unshift(p + '#' + el.id); break; }
      var c = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
      parts.unshift(c && c.length < 30 ? p + '.' + c : p);
    }
    return parts.join(' > ').slice(0, 160);
  }
  var recent = [];
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (!t || !t.closest) return;
    var el = t.closest(INTERACTIVE);
    var href = (el && el.getAttribute('href')) || '';
    var kind = !el ? 'none'
      : el.dataset.track
      || (/^tel:/i.test(href) ? 'call' : /^sms:/i.test(href) ? 'text' : /^mailto:/i.test(href) ? 'email'
      : BOOKING.test(href) ? 'booking' : /\/demos\//.test(href) ? 'demo'
      : el.tagName === 'A' ? (/^https?:/i.test(href) && href.indexOf(location.host) < 0 ? 'external' : 'link')
      : /INPUT|SELECT|TEXTAREA|LABEL/.test(el.tagName) ? 'field' : 'button');
    var x = e.pageX, y = e.pageY, at = Date.now();
    recent = recent.filter(function (r) { return at - r.at < 800 && Math.abs(r.x - x) < 40 && Math.abs(r.y - y) < 40; });
    recent.push({ at: at, x: x, y: y });
    var w = document.documentElement.scrollWidth || innerWidth;
    var target = el || t;
    var data = {
      kind: kind,
      label: kind === 'field' ? undefined : labelOf(target).slice(0, kind === 'none' ? 60 : 100) || undefined,
      href: href.slice(0, 500) || undefined,
      sel: selectorOf(target),
      x: Math.round((x / w) * 1000) / 10, y: Math.round(y), vw: innerWidth, dh: docHeight(),
      dead: kind === 'none' || undefined,
      rage: recent.length >= 3 || undefined,
    };
    if (recent.length >= 3) recent = [];
    track('click', data);
    if (kind === 'call' || kind === 'text' || kind === 'email' || kind === 'booking' || kind === 'external') flush(true);
  }, true);

  // What they copied (an email address, a phone number, a price…).
  document.addEventListener('copy', function () {
    var s = String(window.getSelection ? window.getSelection() : '').replace(/\s+/g, ' ').trim();
    if (s) track('copy', { text: s.slice(0, 120) });
  });

  // Forms: started, which fields were completed (labels only), submitted, abandoned.
  var SECRET = /card|cc-?num|cvc|cvv|exp|pin|ssn|password|routing|account|iban/i;
  var done = {};
  function formName(f) {
    var by = f.getAttribute('aria-labelledby');
    var sec = f.closest('section');
    return (f.id || f.getAttribute('name') || f.getAttribute('aria-label')
      || (by && document.getElementById(by) || {}).textContent
      || (sec && sec.querySelector('h1,h2') || {}).textContent
      || (f.querySelector('h2,h3,legend') || {}).textContent || 'form').replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  function fieldName(el) {
    var lab = (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label');
    return ((lab && lab.textContent) || el.getAttribute('aria-label') || el.placeholder || el.name || el.id || el.type).replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  function formState(f) {
    var name = formName(f);
    var s = forms.filter(function (x) { return x.el === f; })[0];
    if (!s) { s = { el: f, name: name, count: 0, last: null, submitted: false }; forms.push(s); }
    return s;
  }
  document.addEventListener('focusin', function (e) {
    var f = e.target.form || (e.target.closest && e.target.closest('form'));
    if (!f || forms.some(function (x) { return x.el === f; })) return;
    formState(f);
    track('form_start', { form: formName(f) });
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !/INPUT|SELECT|TEXTAREA/.test(el.tagName) || el.type === 'password' || el.type === 'hidden') return;
    var f = el.form || el.closest('form');
    var name = fieldName(el);
    if (f) { var s = formState(f); s.last = name; }
    var key = (f ? formName(f) : '') + '|' + name;
    if (done[key]) return;
    done[key] = 1;
    if (f) formState(f).count++;
    track('field_done', { form: f ? formName(f) : undefined, field: name, filled: el.type === 'checkbox' ? el.checked : !!el.value, sensitive: SECRET.test(name + ' ' + el.id + ' ' + el.name) || undefined });
  });
  document.addEventListener('submit', function (e) {
    formState(e.target).submitted = true;
    track('form_submit', { form: formName(e.target) });
  }, true);
})();
