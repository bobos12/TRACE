/* TRACE Bail demo — core: helpers, shell, router, overlays, live events. */
(function () {
  'use strict';
  var D = window.BAIL;
  var TB = window.TB = { views: {}, state: {}, D: D };
  var $ = TB.$ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = TB.$$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- icons ---------- */
  var P = {
    dash: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    bond: 'M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h6',
    leads: 'M3 4h18l-7 8v6l-4 2v-8z',
    gavel: 'M14.5 3.5l6 6M10.5 7.5l6 6M12.5 5.5l-5 5 4 4 5-5M9.5 12.5L3 19l2 2 6.5-6.5M13 21h8',
    cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
    pin: 'M12 21s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    card: 'M3 6h18v12H3zM3 10h18M7 15h4',
    pen: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
    msg: 'M4 5h16v11H9l-5 4z',
    alert: 'M12 3L2 20h20zM12 10v4M12 17v.5',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    stamp: 'M4 13h16v4H4zM6 21h12M9.5 13l-1-4a3.5 3.5 0 1 1 7 0l-1 4',
    chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
    users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7.5M18 15c2.5.5 4 2.5 4 6',
    zap: 'M13 2L4 14h7l-1 8 9-12h-7z',
    sliders: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
    phone: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z',
    mobile: 'M7 2h10v20H7zM11 18h2',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21',
    bell: 'M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5h4',
    plus: 'M12 5v14M5 12h14',
    x: 'M6 6l12 12M18 6L6 18',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    chevr: 'M9 6l6 6-6 6', chevl: 'M15 6l-6 6 6 6', chevd: 'M6 9l6 6 6-6', chevu: 'M6 15l6-6 6 6',
    arrow: 'M4 12h16M14 6l6 6-6 6',
    up: 'M7 17L17 7M9 7h8v8', down: 'M7 7l10 10M17 9v8H9',
    moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    menu: 'M3 6h18M3 12h18M3 18h18',
    download: 'M12 4v11M7 10l5 5 5-5M4 20h16',
    upload: 'M12 16V5M7 10l5-5 5 5M4 20h16',
    send: 'M3 20.5L21 12 3 3.5v6.6l12 1.9-12 1.9z',
    spark: 'M12 3v5M12 16v5M3 12h5M16 12h5M6.5 6.5l2.5 2.5M15 15l2.5 2.5M6.5 17.5L9 15M15 9l2.5-2.5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    doc: 'M6 3h9l4 4v14H6zM14 3v5h5',
    user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7',
    more: 'M4 11h2v2H4zM11 11h2v2h-2zM18 11h2v2h-2z',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z',
    camera: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 11.5v1',
    refresh: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4',
    ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
    note: 'M5 4h14v12l-4 4H5zM15 20v-4h4',
    jail: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-8M12 21v-8M15 21v-8',
    dollar: 'M12 3v18M16.5 7.5C16 6 14.5 5 12 5S7.5 6.2 7.5 8s1.5 2.7 4.5 3.3 4.5 1.5 4.5 3.4-2 3.3-4.5 3.3-4.3-1-4.8-2.5',
    print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    filter: 'M3 5h18M6 12h12M10 19h4',
    grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
    play: 'M7 4l13 8-13 8z',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
    link: 'M10 14l4-4M8.5 11.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M15.5 12.5l2-2a3.5 3.5 0 0 0-5-5l-2 2',
    mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
    keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10'
  };
  var ic = TB.ic = function (n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (P[n] || P.dash) + '"/></svg>'; };

  /* ---------- formatting ---------- */
  var esc = TB.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = TB.money = function (n, short) {
    if (short && Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (short && Math.abs(n) >= 1e4) return '$' + (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return '$' + Math.round(n).toLocaleString('en-US');
  };
  var dd = TB.d = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  TB.dy = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  TB.dw = function (d) { return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
  TB.dl = function (d) { return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };
  TB.t = function (d) { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  var sameDay = TB.sameDay = function (a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
  var daysFrom = TB.daysFrom = function (d) { var x = new Date(d); x.setHours(0, 0, 0, 0); var t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((x - t) / 86400000); };
  TB.rel = function (d) {
    var s = (Date.now() - d.getTime()) / 1000;
    if (s < 45) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    var n = Math.round(s / 86400); return n === 1 ? 'yesterday' : n < 30 ? n + ' days ago' : dd(d);
  };
  TB.when = function (d) {
    var n = daysFrom(d);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    if (n > 1 && n < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
    return n < 0 ? Math.abs(n) + ' days ago' : 'In ' + n + ' days';
  };
  var initials = TB.initials = function (n) { return n.split(' ').map(function (p) { return p[0]; }).slice(0, 2).join(''); };
  var tone = function (n) { var h = 0; for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return 1 + Math.abs(h) % 5; };
  TB.av = function (name, cls) { return '<span class="av t' + tone(name) + ' ' + (cls || '') + '" aria-hidden="true">' + esc(initials(name)) + '</span>'; };
  TB.statusChip = function (s) {
    var m = { Active: 'ok', Pending: 'warn', Forfeiture: 'bad', Exonerated: 'mute', Surrendered: 'info', Missed: 'bad', 'On time': 'ok', Scheduled: 'info', Appeared: 'ok', Completed: 'ok', Viewed: 'info', Sent: 'warn', Draft: 'mute', Declined: 'bad', 'Past due': 'bad', Current: 'ok', 'Paid in full': 'mute', Due: 'warn' };
    return '<span class="chip ' + (m[s] || '') + '">' + esc(s) + '</span>';
  };
  TB.risk = function (r) {
    var c = r >= 60 ? 'var(--danger)' : r >= 35 ? 'var(--warning)' : 'var(--success)';
    return '<span class="score" title="Risk score ' + r + ' of 100"><span class="sb"><i style="width:' + r + '%;background:' + c + '"></i></span>' + r + '</span>';
  };
  TB.nextCourt = function (b) { var t = new Date(); t.setHours(0, 0, 0, 0); return b.courtDates.find(function (c) { return c.date >= t && c.status === 'Scheduled'; }) || null; };
  TB.bond = function (id) { return D.bonds.find(function (b) { return b.id === id; }); };
  TB.cst = function (seedStr) {
    var h = 0; for (var i = 0; i < seedStr.length; i++) h = (h * 33 + seedStr.charCodeAt(i)) >>> 0;
    var out = '<div class="cst" aria-hidden="true">'; for (var k = 0; k < 9; k++) out += '<i class="' + (k === h % 9 ? 'v' : (h >> k) & 1 ? 'on' : '') + '"></i>'; return out + '</div>';
  };

  /* ---------- charts ---------- */
  TB.bars = function (vals, labels, o) {
    o = o || {}; var W = 640, H = o.h || 220, pt = 14, pb = 26, max = Math.max.apply(null, vals) * 1.1, n = vals.length, gap = W / n, bw = Math.min(34, gap * 0.56);
    var s = '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Bar chart') + '">';
    [0.25, 0.5, 0.75].forEach(function (f) { var y = pt + (H - pt - pb) * (1 - f); s += '<line class="grid-l" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/>'; });
    vals.forEach(function (v, i) {
      var h = (H - pt - pb) * v / max, x = gap * i + (gap - bw) / 2, y = H - pb - h, hi = o.hi === i || (o.hi == null && i === n - 1);
      s += '<g class="b" data-tip="' + esc(labels[i].full || labels[i]) + '|' + esc(o.fmt ? o.fmt(v) : v) + '"><rect class="hit" x="' + (gap * i) + '" y="0" width="' + gap + '" height="' + H + '"/>' +
        '<path class="barr' + (hi ? ' hi' : '') + '" d="M' + x + ' ' + (H - pb) + 'V' + (y + 3) + 'q0-3 3-3h' + (bw - 6) + 'q3 0 3 3V' + (H - pb) + 'z" style="transform-origin:0 ' + (H - pb) + 'px;animation:barUp .8s ' + (i * 40) + 'ms var(--trace) both"/>' +
        '<text class="ax" x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(labels[i].s || labels[i]) + '</text></g>';
      if (hi) s += '<path d="M' + (x + bw / 2 - 5) + ' ' + (y - 10) + 'h10l-5 6z" fill="var(--vermilion)"/>';
    });
    s += '<line class="base" x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"/></svg><div class="tip"></div></div>';
    return s;
  };
  TB.line = function (vals, labels, o) {
    o = o || {}; var W = 640, H = o.h || 220, pt = 16, pb = 26, pl = 4, pr = 48;
    var mn = o.min != null ? o.min : Math.min.apply(null, vals) * 0.9, mx = o.max != null ? o.max : Math.max.apply(null, vals) * 1.05;
    var X = function (i) { return pl + (W - pl - pr) * i / (vals.length - 1); }, Y = function (v) { return pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)); };
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    var len = 0; for (var i = 1; i < vals.length; i++) len += Math.hypot(X(i) - X(i - 1), Y(vals[i]) - Y(vals[i - 1]));
    var s = '<div class="chart" data-line=\'' + JSON.stringify({ v: vals, l: labels.map(function (l) { return l.full || l; }), f: o.unit || '', p: o.pre || '', mn: mn, mx: mx, W: W, H: H, pt: pt, pb: pb, pl: pl, pr: pr }) + '\'><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Line chart') + '">';
    [0, 0.5, 1].forEach(function (f) { var y = pt + (H - pt - pb) * f; s += '<line class="grid-l" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text class="ax" x="' + (W - 2) + '" y="' + (y - 5) + '" text-anchor="end">' + esc((o.pre || '') + (o.fmtAx ? o.fmtAx(mx - (mx - mn) * f) : Math.round(mx - (mx - mn) * f)) + (o.unit || '')) + '</text>'; });
    s += '<path class="area" d="' + d + 'L' + X(vals.length - 1) + ' ' + (H - pb) + 'L' + X(0) + ' ' + (H - pb) + 'z"/>';
    s += '<path class="ln draw" style="--len:' + Math.ceil(len) + '" d="' + d + '"/>';
    s += '<circle class="endpt" cx="' + X(vals.length - 1) + '" cy="' + Y(vals[vals.length - 1]) + '" r="5"/>';
    labels.forEach(function (l, i) { if (i % (o.every || 1) === 0 || i === labels.length - 1) s += '<text class="ax" x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="' + (i === 0 ? 'start' : 'middle') + '">' + esc(l.s || l) + '</text>'; });
    s += '<line class="xh" y1="' + pt + '" y2="' + (H - pb) + '" style="display:none"/><circle class="xdot" r="5" style="display:none"/><rect class="hov" x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';
    return s + '</svg><div class="tip"></div></div>';
  };
  TB.spark = function (vals) {
    var W = 84, H = 30, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    var pts = vals.map(function (v, i) { return [i * W / (vals.length - 1), 3 + (H - 6) * (1 - (v - mn) / ((mx - mn) || 1))]; });
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('') + '"/><circle cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="2.5"/></svg>';
  };
  TB.hbars = function (rows, o) {
    o = o || {}; var mx = Math.max.apply(null, rows.map(function (r) { return r.v; }));
    return '<div class="hbars">' + rows.map(function (r, i) { return '<div class="hbar"><span>' + esc(r.k) + '</span><span class="tr"><span class="fl' + (i === 0 && o.hiFirst ? ' v' : '') + '" style="width:' + (100 * r.v / mx).toFixed(1) + '%;animation-delay:' + i * 70 + 'ms"></span></span><span class="num">' + esc(o.fmt ? o.fmt(r.v) : r.v) + '</span></div>'; }).join('') + '</div>';
  };
  var st = document.createElement('style'); st.textContent = '@keyframes barUp{from{transform:scaleY(0)}}'; document.head.appendChild(st);

  function bindCharts(root) {
    $$('.chart', root).forEach(function (ch) {
      var tip = $('.tip', ch); if (!tip) return;
      $$('[data-tip]', ch).forEach(function (g) {
        g.addEventListener('mouseenter', function () {
          var p = g.getAttribute('data-tip').split('|'); tip.innerHTML = '<small>' + esc(p[0]) + '</small><b>' + esc(p[1]) + '</b>';
          var r = g.querySelector('.barr').getBoundingClientRect(), c = ch.getBoundingClientRect();
          tip.style.left = (r.left - c.left + r.width / 2) + 'px'; tip.style.top = (r.top - c.top) + 'px'; tip.classList.add('on');
        });
        g.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
      });
      var cfg = ch.getAttribute('data-line'); if (!cfg) return; cfg = JSON.parse(cfg);
      var svg = $('svg', ch), xh = $('.xh', ch), dot = $('.xdot', ch), hov = $('.hov', ch);
      hov.addEventListener('mousemove', function (e) {
        var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * cfg.W;
        var i = Math.max(0, Math.min(cfg.v.length - 1, Math.round((x - cfg.pl) / ((cfg.W - cfg.pl - cfg.pr) / (cfg.v.length - 1)))));
        var X = cfg.pl + (cfg.W - cfg.pl - cfg.pr) * i / (cfg.v.length - 1), Y = cfg.pt + (cfg.H - cfg.pt - cfg.pb) * (1 - (cfg.v[i] - cfg.mn) / (cfg.mx - cfg.mn));
        xh.setAttribute('x1', X); xh.setAttribute('x2', X); xh.style.display = ''; dot.setAttribute('cx', X); dot.setAttribute('cy', Y); dot.style.display = '';
        var v = cfg.v[i]; tip.innerHTML = '<small>' + esc(cfg.l[i]) + '</small><b>' + esc(cfg.p + (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v) + cfg.f) + '</b>';
        tip.style.left = (X / cfg.W * r.width) + 'px'; tip.style.top = (Y / cfg.H * r.height) + 'px'; tip.classList.add('on');
      });
      hov.addEventListener('mouseleave', function () { xh.style.display = 'none'; dot.style.display = 'none'; tip.classList.remove('on'); });
    });
  }
  function countUp(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('[data-count]', root).forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-count')), pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '', dec = +(el.getAttribute('data-dec') || 0), t0 = performance.now();
      (function f(t) { var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3), v = to * e; el.textContent = pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf; if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }

  /* ---------- overlays ---------- */
  var layer = null;
  TB.close = function () { if (!layer) return; var l = layer; layer = null; l.forEach(function (e) { e.remove(); }); document.body.style.overflow = ''; if (TB._ret) { try { TB._ret.focus(); } catch (e) { } TB._ret = null; } };
  function open(kind, html, cls) {
    TB.close(); TB._ret = document.activeElement;
    var sc = document.createElement('div'); sc.className = 'scrim'; sc.addEventListener('click', TB.close);
    var el = document.createElement('div'); el.className = kind + ' ' + (cls || ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = html;
    document.body.appendChild(sc); document.body.appendChild(el); layer = [sc, el]; document.body.style.overflow = 'hidden';
    setTimeout(function () { var f = el.querySelector('[autofocus],input,textarea,select,button:not(.x)'); if (f) f.focus(); }, 30);
    return el;
  }
  TB.modal = function (title, sub, body, foot, cls) {
    return open('modal', '<div class="mh"><div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><button class="iconbtn x" data-act="close" aria-label="Close">' + ic('x') + '</button></div><div class="mb">' + body + '</div>' + (foot ? '<div class="mf">' + foot + '</div>' : ''), cls);
  };
  TB.drawer = function (title, body, foot, cls) {
    return open('drawer', '<div class="dh"><h2>' + title + '</h2><button class="iconbtn x" data-act="close" aria-label="Close">' + ic('x') + '</button></div><div class="db">' + body + '</div>' + (foot ? '<div class="df">' + foot + '</div>' : ''), cls);
  };
  TB.toast = function (title, text, o) {
    o = o || {}; var box = $('#toasts'); var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<i class="nq ' + (o.tone || '') + '"></i><div class="grow"><b>' + esc(title) + '</b>' + (text ? '<small>' + esc(text) + '</small>' : '') + (o.href ? '<div style="margin-top:8px"><a href="' + o.href + '" style="font-weight:600;font-size:13px">' + esc(o.cta || 'Open') + ' →</a></div>' : '') + '</div><button aria-label="Dismiss">' + ic('x', 'sm') + '</button><span class="tm"></span>';
    var kill = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); };
    t.querySelector('button').onclick = kill; t.querySelector('a') && t.querySelector('a').addEventListener('click', kill);
    box.appendChild(t); while (box.children.length > 3) box.firstChild.remove();
    var tm = setTimeout(kill, 5000); t.addEventListener('mouseenter', function () { clearTimeout(tm); t.querySelector('.tm').style.animationPlayState = 'paused'; });
    t.addEventListener('mouseleave', function () { tm = setTimeout(kill, 2500); });
  };

  /* ---------- feed & notifications ---------- */
  TB.pushFeed = function (t, html) {
    var item = { t: t, html: html, at: new Date() }; D.feed.unshift(item);
    var ul = $('#feed'); if (ul) { var li = document.createElement('li'); li.className = 'new'; li.innerHTML = feedLi(item); ul.prepend(li); while (ul.children.length > 7) ul.lastChild.remove(); }
  };
  var feedLi = TB.feedLi = function (f) { return '<i class="nq ' + (f.t === 'k' ? '' : f.t) + '"></i><div class="grow" style="white-space:normal"><span>' + f.html + '</span></div><span class="time" data-rel="' + f.at.getTime() + '">' + TB.rel(f.at) + '</span>'; };
  TB.notify = function (n) { n.id = 'n' + Date.now(); n.at = new Date(); n.unread = true; D.notifications.unshift(n); badge(); };
  function badge() { var u = D.notifications.some(function (n) { return n.unread; }); var b = $('#bellDot'); if (b) b.style.display = u ? '' : 'none'; }
  TB.badge = badge;

  /* ---------- shell ---------- */
  var NAV = [
    { g: 'Workspace' },
    { k: 'dash', l: 'Dashboard', i: 'dash', h: '#/' },
    { k: 'bonds', l: 'Bonds', i: 'bond', h: '#/bonds', c: function () { return D.bonds.filter(function (b) { return b.status === 'Active'; }).length; } },
    { k: 'leads', l: 'Leads', i: 'leads', h: '#/leads', c: function () { return D.leads.filter(function (l) { return l.stage === 'New'; }).length; }, hot: true },
    { k: 'court', l: 'Court calendar', i: 'gavel', h: '#/court' },
    { k: 'checkins', l: 'Check-ins', i: 'pin', h: '#/checkins', c: function () { return D.checkins.filter(function (c) { return c.status === 'Missed'; }).length; }, hot: true },
    { k: 'messages', l: 'Messages', i: 'msg', h: '#/messages', c: function () { return D.threads.reduce(function (s, t) { return s + t.unread; }, 0); } },
    { g: 'Money & paperwork' },
    { k: 'payments', l: 'Payments', i: 'card', h: '#/payments' },
    { k: 'documents', l: 'E-sign documents', i: 'pen', h: '#/documents', c: function () { return D.docs.filter(function (d) { return d.status === 'Sent' || d.status === 'Viewed'; }).length; } },
    { k: 'powers', l: 'Powers & sureties', i: 'stamp', h: '#/powers' },
    { k: 'risk', l: 'Risk & forfeitures', i: 'shield', h: '#/risk' },
    { g: 'Agency' },
    { k: 'reports', l: 'Reports', i: 'chart', h: '#/reports' },
    { k: 'team', l: 'Team & on-call', i: 'users', h: '#/team' },
    { k: 'automations', l: 'Automations', i: 'zap', h: '#/automations' },
    { k: 'agent', l: 'Agent app', i: 'mobile', h: '#/agent' },
    { k: 'settings', l: 'Settings', i: 'sliders', h: '#/settings' }
  ];
  TB.NAV = NAV;
  function navHtml(cur) {
    return NAV.map(function (n) {
      if (n.g) return '<h6>' + n.g + '</h6>';
      var c = n.c ? n.c() : null;
      return '<a href="' + n.h + '" class="' + (n.k === cur ? 'on' : '') + '"' + (n.k === cur ? ' aria-current="page"' : '') + '>' + ic(n.i) + '<span>' + n.l + '</span>' + (c ? '<span class="ct' + (n.hot ? ' hot' : '') + '">' + c + '</span>' : '') + '</a>';
    }).join('');
  }
  TB.refreshNav = function () { $('#nav').innerHTML = navHtml(TB.cur); };

  function shell() {
    var me = D.agents[0];
    document.body.insertAdjacentHTML('afterbegin',
      '<div class="ribbon" role="note"><span><b>◆</b> TRACE Bail<span class="hide-xs"> · interactive demo</span></span><span class="hide-s">Sample data — click anything, nothing is saved</span><a href="/contact" target="_top">Book a walkthrough</a></div>' +
      '<div class="app"><aside class="side" id="side" aria-label="Main">' +
      '<div class="brand"><svg class="sym" viewBox="0 0 240 240" aria-hidden="true"><path fill="var(--vermilion)" d="M120 42.05L167.9 89.95L120 137.85L72.1 89.95Z"/><path fill="var(--ink)" d="M59.9 102.15L107.81 150.05L59.9 197.95L12 150.05Z"/><path fill="var(--ink)" d="M180.1 102.15L228 150.05L180.1 197.95L132.19 150.05Z"/></svg><div><b>TRACE Bail</b><small>Agency portal</small></div></div>' +
      '<button class="ws" data-act="workspace"><span class="av t1">IB</span><div><b>' + esc(D.agency.name) + '</b><small>' + esc(D.agency.city) + ' · demo</small></div>' + ic('chevd', 'sm') + '</button>' +
      '<nav class="nav" id="nav"></nav>' +
      '<div class="foot">Built by <svg viewBox="0 0 240 240" width="14" height="14" aria-hidden="true"><path fill="var(--vermilion)" d="M120 42.05L167.9 89.95L120 137.85L72.1 89.95Z"/><path fill="var(--ink)" d="M59.9 102.15L107.81 150.05L59.9 197.95L12 150.05Z"/><path fill="var(--ink)" d="M180.1 102.15L228 150.05L180.1 197.95L132.19 150.05Z"/></svg><b style="color:var(--ink);letter-spacing:.08em">TRACE</b></div></aside>' +
      '<div class="main"><header class="top"><button class="iconbtn menu-btn" data-act="menu" aria-label="Open menu">' + ic('menu') + '</button><nav class="crumbs" id="crumbs" aria-label="Breadcrumb"></nav><span class="sp"></span>' +
      '<button class="search" data-act="palette" aria-label="Search">' + ic('search', 'sm') + '<span>Search bonds, people, pages…</span><kbd>⌘K</kbd></button>' +
      '<button class="btn" data-act="copilot" aria-label="Ask the AI copilot">' + ic('spark', 'sm') + '<span class="lbl">Ask AI</span></button>' +
      '<button class="iconbtn" data-act="theme" aria-label="Toggle dark mode" id="themeBtn">' + ic('moon') + '</button>' +
      '<button class="iconbtn" data-act="notifs" aria-label="Notifications">' + ic('bell') + '<span class="dot" id="bellDot"></span></button>' +
      '<button class="me" data-act="profile" aria-label="Your profile">' + TB.av(me.name, 'sm') + '<span class="nm" style="font-weight:500">' + esc(me.first) + '</span></button>' +
      '</header><main class="view" id="view" tabindex="-1"></main></div></div>' +
      '<nav class="bnav" aria-label="Quick"><a href="#/" data-b="dash">' + ic('dash') + 'Home</a><a href="#/bonds" data-b="bonds">' + ic('bond') + 'Bonds</a><a href="#/new" class="add" data-b="new"><span class="b">' + ic('plus') + '</span><small>New bond</small></a><a href="#/court" data-b="court">' + ic('gavel') + 'Court</a><button data-act="menu">' + ic('menu') + 'More</button></nav>' +
      '<div class="toasts" id="toasts" aria-live="polite"></div>');
  }

  /* ---------- router ---------- */
  TB.parse = function () {
    var h = location.hash.replace(/^#\/?/, ''); var q = {}; var parts = h.split('?');
    if (parts[1]) parts[1].split('&').forEach(function (kv) { var a = kv.split('='); q[a[0]] = decodeURIComponent(a[1] || ''); });
    var seg = parts[0].split('/').filter(Boolean);
    return { name: seg[0] || 'dash', id: seg[1] ? decodeURIComponent(seg[1]) : null, q: q };
  };
  var lastKey = '';
  TB.render = function (keep) {
    var r = TB.parse(); var name = r.name;
    if (name === 'bonds' && r.id) name = 'bond';
    var v = TB.views[name] || TB.views.dash;
    var out = v(r); var view = $('#view');
    var navKey = { bond: 'bonds', new: 'bonds' }[name] || name; TB.cur = navKey;
    view.innerHTML = out.html;
    $('#crumbs').innerHTML = (out.crumbs || []).map(function (c, i, a) { return i === a.length - 1 ? '<b>' + esc(c[0]) + '</b>' : '<a class="hs" href="' + c[1] + '">' + esc(c[0]) + '</a><span class="hs" aria-hidden="true">' + ic('chevr', 'xs') + '</span>'; }).join('');
    document.title = (out.title || 'Dashboard') + ' · TRACE Bail demo';
    TB.refreshNav();
    $$('.bnav [data-b]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-b') === navKey || (navKey === 'bonds' && name === 'new' && a.getAttribute('data-b') === 'new')); });
    var key = location.hash.split('?')[0];
    if (!keep && key !== lastKey) { window.scrollTo(0, 0); view.style.animation = 'none'; void view.offsetWidth; view.style.animation = ''; }
    lastKey = key;
    bindCharts(view); if (!keep) countUp(view);
    if (out.mount) out.mount(view);
    $('#side').classList.remove('open');
  };
  TB.go = function (h) { if (location.hash === h) TB.render(); else location.hash = h; };

  /* ---------- actions ---------- */
  var A = TB.actions = {
    close: TB.close,
    menu: function () { var s = $('#side'); s.classList.toggle('open'); if (s.classList.contains('open')) { var sc = document.createElement('div'); sc.className = 'scrim'; sc.style.zIndex = 39; sc.onclick = function () { s.classList.remove('open'); sc.remove(); }; document.body.appendChild(sc); var obs = setInterval(function () { if (!s.classList.contains('open')) { sc.remove(); clearInterval(obs); } }, 200); } },
    theme: function () { var d = document.documentElement; var t = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', t); try { localStorage.setItem('tb-theme', t); } catch (e) { } themeIcon(); },
    workspace: function () { TB.toast('One workspace per agency', 'Multi-office agencies switch between locations here.'); },
    profile: function () {
      var me = D.agents[0];
      TB.drawer('Your profile', '<div class="profile">' + TB.av(me.name, 'xl') + '<div><h2>' + esc(me.name) + '</h2><div class="muted">' + esc(me.role) + '</div><div class="meta"><span class="chip ok">On call</span><span class="tag">' + esc(me.langs) + '</span></div></div></div><div class="divider"></div><dl class="kv"><dt>Phone</dt><dd class="mono">' + me.phone + '</dd><dt>License</dt><dd class="mono">' + me.lic + '</dd><dt>Role</dt><dd>Owner — full access</dd><dt>Two-factor</dt><dd><span class="chip ok">Enabled</span></dd><dt>Last sign-in</dt><dd>Today, from Houston, TX</dd></dl><div class="divider"></div><h3>Keyboard shortcuts</h3><ul class="list"><li><span class="grow">Search everything</span><kbd>⌘ K</kbd></li><li><span class="grow">New bond</span><kbd>N</kbd></li><li><span class="grow">Toggle dark mode</span><kbd>D</kbd></li><li><span class="grow">Go to dashboard / bonds / leads</span><kbd>G</kbd> <kbd>D</kbd>·<kbd>B</kbd>·<kbd>L</kbd></li></ul>', '<button class="btn" data-act="close">Close</button>', 'narrow');
    },
    notifs: function () {
      var html = '<div class="split" style="margin-bottom:8px"><span class="muted">' + D.notifications.filter(function (n) { return n.unread; }).length + ' unread</span><button class="btn ghost sm" data-act="readAll">Mark all read</button></div><ul class="list">' +
        D.notifications.map(function (n) { return '<li class="click" data-go="' + n.href + '" style="align-items:flex-start' + (n.unread ? '' : ';opacity:.72') + '"><span class="av sm" style="border-radius:var(--r)">' + ic(n.icon === 'gavel' ? 'gavel' : n.icon, 'xs') + '</span><div class="grow" style="white-space:normal"><b>' + esc(n.title) + (n.unread ? ' <i style="display:inline-block;width:7px;height:7px;background:var(--vermilion);transform:rotate(45deg);margin-inline-start:4px"></i>' : '') + '</b><small style="white-space:normal">' + esc(n.text) + '</small></div><span class="time">' + TB.rel(n.at) + '</span></li>'; }).join('') + '</ul>';
      TB.drawer('Notifications', html, '<a class="btn" href="#/automations" data-act="close">Notification settings</a>', 'narrow');
    },
    readAll: function () { D.notifications.forEach(function (n) { n.unread = false; }); badge(); A.notifs(); },
    palette: function () { TB.openPalette(); }
  };
  function themeIcon() { var b = $('#themeBtn'); if (b) b.innerHTML = ic(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon'); }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    if (a) { var fn = A[a.getAttribute('data-act')]; if (fn) { e.preventDefault(); fn(a, e); } return; }
    var g = e.target.closest('[data-go]');
    var inner = e.target.closest('a,button,input,label,select,textarea'); if (g && (!inner || inner === g || !g.contains(inner))) { var h = g.getAttribute('data-go'); TB.close(); TB.go(h); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (layer) TB.close(); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); TB.openPalette(); return; }
    var tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable || layer || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); TB.openPalette(); }
    else if (e.key === 'n') TB.go('#/new');
    else if (e.key === 'd' && !TB._g) A.theme();
    else if (e.key === 'g') { TB._g = true; setTimeout(function () { TB._g = false; }, 900); }
    else if (TB._g) { var m = { d: '#/', b: '#/bonds', l: '#/leads', c: '#/court', p: '#/payments', m: '#/messages', r: '#/reports' }[e.key]; TB._g = false; if (m) TB.go(m); }
  });
  // Focus trap for dialogs.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !layer) return; var box = layer[1]; var f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return; var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- command palette ---------- */
  TB.openPalette = function () {
    var el = open('palette', '<div class="pin2">' + ic('search') + '<input id="pq" placeholder="Search bonds, defendants, cosigners, pages or actions…" aria-label="Search" autocomplete="off"><kbd>esc</kbd></div><div class="res" id="pres" role="listbox"></div><div class="pf"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span>Try “court”, “Garcia” or “IB-26”</span></div>');
    var inp = $('#pq', el), res = $('#pres', el), idx = 0, items = [];
    function build(q) {
      q = q.trim().toLowerCase(); items = [];
      var acts = [
        { g: 'Actions', i: 'plus', t: 'New bond', s: 'Start the 5-step bond wizard', h: '#/new' },
        { g: 'Actions', i: 'card', t: 'Record a payment', s: 'Card, Zelle, cash or ACH', h: '#/payments?record=1' },
        { g: 'Actions', i: 'pen', t: 'Send a document for signature', s: 'Indemnity, application, payment plan', h: '#/documents?send=1' },
        { g: 'Actions', i: 'msg', t: 'Text a court reminder', s: 'English or Spanish', h: '#/messages' },
        { g: 'Actions', i: 'moon', t: 'Toggle dark mode', s: 'Light and dark themes', fn: function () { A.theme(); } }
      ];
      var pages = NAV.filter(function (n) { return n.k; }).map(function (n) { return { g: 'Pages', i: n.i, t: n.l, s: 'Go to ' + n.l.toLowerCase(), h: n.h }; });
      var bonds = D.bonds.filter(function (b) { return !q || (b.def.name + ' ' + b.id + ' ' + b.cosigners.map(function (c) { return c.name; }).join(' ') + ' ' + b.charges[0].d).toLowerCase().indexOf(q) > -1; }).slice(0, q ? 8 : 4)
        .map(function (b) { return { g: 'Bonds', av: b.def.name, t: b.def.name, s: b.id + ' · ' + money(b.amount) + ' · ' + b.charges[0].d, h: '#/bonds/' + b.id, chip: b.status }; });
      var leads = D.leads.filter(function (l) { return q && (l.def + ' ' + l.caller).toLowerCase().indexOf(q) > -1; }).slice(0, 4).map(function (l) { return { g: 'Leads', av: l.def, t: l.def, s: 'Lead · ' + l.stage + ' · ' + l.jail.name, h: '#/leads?open=' + l.id }; });
      var f = function (x) { return !q || (x.t + ' ' + x.s).toLowerCase().indexOf(q) > -1; };
      items = q ? bonds.concat(leads, pages.filter(f), acts.filter(f)) : acts.slice(0, 3).concat(bonds, pages.slice(0, 6));
      idx = 0; draw();
    }
    function draw() {
      if (!items.length) { res.innerHTML = '<div class="empty">' + TB.cst('none') + 'No matches. Try a name, bond number or page.</div>'; return; }
      var g = '', out = '';
      items.forEach(function (x, i) {
        if (x.g !== g) { g = x.g; out += '<div class="grp">' + g + '</div>'; }
        out += '<button class="it' + (i === idx ? ' on' : '') + '" data-i="' + i + '" role="option" aria-selected="' + (i === idx) + '">' + (x.av ? TB.av(x.av, 'sm') : '<span class="av sm" style="border-radius:var(--r)">' + ic(x.i, 'xs') + '</span>') + '<span class="grow"><b style="font-weight:500">' + esc(x.t) + '</b><br><small>' + esc(x.s) + '</small></span>' + (x.chip ? TB.statusChip(x.chip) : ic('arrow', 'sm')) + '</button>';
      });
      res.innerHTML = out; var on = $('.it.on', res); if (on) on.scrollIntoView({ block: 'nearest' });
    }
    function run(i) { var x = items[i]; if (!x) return; TB.close(); if (x.fn) x.fn(); else TB.go(x.h); }
    inp.addEventListener('input', function () { build(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(idx); }
    });
    res.addEventListener('click', function (e) { var b = e.target.closest('.it'); if (b) run(+b.getAttribute('data-i')); });
    res.addEventListener('mousemove', function (e) { var b = e.target.closest('.it'); if (b && +b.getAttribute('data-i') !== idx) { idx = +b.getAttribute('data-i'); $$('.it', res).forEach(function (x, i) { x.classList.toggle('on', i === idx); }); } });
    build(''); inp.focus();
  };

  /* ---------- live simulation ---------- */
  var liveN = 0;
  function liveTick() {
    var kinds = ['lead', 'checkin', 'payment', 'signed', 'reply', 'checkin', 'payment'];
    var k = kinds[liveN++ % kinds.length];
    var act = D.bonds.filter(function (b) { return b.status === 'Active'; });
    var b = act[Math.floor(Math.random() * act.length)];
    if (k === 'lead') {
      var p = D.person(), c = D.person(), j = D.jails[Math.floor(Math.random() * 3)], ch = D.charges[Math.floor(Math.random() * D.charges.length)];
      var src = Math.random() < 0.6 ? 'AI assistant' : 'Website form';
      var l = { id: 'L-' + (5300 + liveN), def: p.name, caller: c.name, rel: D.rels[Math.floor(Math.random() * D.rels.length)], phone: D.phone(), jail: j, charge: ch.d, amount: Math.round((ch.amt[0] + Math.random() * (ch.amt[1] - ch.amt[0])) / 500) * 500, source: src, stage: 'New', at: new Date(), lang: Math.random() < 0.35 ? 'ES' : 'EN', agent: null, note: src === 'AI assistant' ? 'Assistant collected jail, charge and callback number.' : 'Submitted the Start Bail form.', fresh: true };
      D.leads.unshift(l);
      TB.toast('New lead · ' + src, c.name + ' needs a bond for ' + p.name + ' at ' + j.name + '.', { href: '#/leads?open=' + l.id, cta: 'Open lead' });
      TB.pushFeed('v', '<b>' + src + '</b> took a new lead · ' + esc(p.name) + ', ' + esc(j.name));
      TB.notify({ icon: 'spark', tone: 'v', title: 'New lead from the ' + src.toLowerCase(), text: c.name + ' needs a bond for ' + p.name + '.', href: '#/leads?open=' + l.id });
    } else if (k === 'checkin') {
      var ci = { bond: b, at: new Date(), method: 'App · selfie + GPS', status: 'On time', x: 20 + Math.random() * 60, y: 18 + Math.random() * 64, due: D.day(7) };
      D.checkins.unshift(ci); b.lastCheck = ci.at;
      TB.toast('Check-in received', b.def.name + ' checked in with selfie and GPS.', { tone: 'g', href: '#/bonds/' + b.id, cta: 'View bond' });
      TB.pushFeed('g', '<b>' + esc(b.def.name) + '</b> checked in · selfie + GPS');
    } else if (k === 'payment') {
      var pb = act.filter(function (x) { return x.balance > 0; })[0] || b; var amt = Math.min(pb.balance || 100, pb.plan ? pb.plan.amount : 100);
      var method = Math.random() < 0.5 ? 'Zelle' : 'Card';
      D.payments.unshift({ id: 'PMT-' + (88500 + liveN), bond: pb, amount: amt, at: new Date(), method: method, by: pb.cosigners[0].name, kind: 'Installment' });
      pb.collected += amt; pb.balance = Math.max(0, pb.balance - amt); if (pb.balance === 0) pb.pastDue = false;
      TB.toast('Payment received · ' + money(amt), pb.cosigners[0].name + ' paid by ' + method + ' for ' + pb.id + '.', { tone: 'g', href: '#/bonds/' + pb.id + '?tab=payments', cta: 'View payment' });
      TB.pushFeed('g', '<b>' + esc(pb.cosigners[0].name) + '</b> paid ' + money(amt) + ' by ' + method);
    } else if (k === 'signed') {
      var d = D.docs.find(function (x) { return x.status === 'Sent' || x.status === 'Viewed'; });
      if (!d) return; d.status = 'Completed'; d.done = new Date();
      TB.toast('Document signed', d.signer + ' signed the ' + d.tpl.name.toLowerCase() + '.', { tone: 'g', href: '#/documents?open=' + d.id, cta: 'View document' });
      TB.pushFeed('k', '<b>' + esc(d.signer) + '</b> signed the ' + esc(d.tpl.name.toLowerCase()));
      TB.notify({ icon: 'pen', tone: 'g', title: 'Document signed', text: d.signer + ' signed the ' + d.tpl.name.toLowerCase() + '.', href: '#/documents?open=' + d.id });
    } else if (k === 'reply') {
      var t = D.threads[Math.floor(Math.random() * 3) + 2];
      t.msgs.push({ dir: 'in', text: t.lang === 'ES' ? 'Gracias, confirmado para la corte.' : 'Thanks! Confirmed for court.', at: new Date() }); t.unread++;
      TB.toast('New message', t.who + ': ' + t.msgs[t.msgs.length - 1].text, { href: '#/messages?t=' + t.id, cta: 'Reply' });
    }
    TB.refreshNav();
    if (TB.onLive) TB.onLive(k);
  }
  function schedule() { setTimeout(function () { if (!document.hidden && !layer) liveTick(); schedule(); }, 26000 + Math.random() * 14000); }
  setInterval(function () { $$('[data-rel]').forEach(function (el) { el.textContent = TB.rel(new Date(+el.getAttribute('data-rel'))); }); }, 30000);

  /* ---------- boot ---------- */
  TB.boot = function () {
    try { var t = localStorage.getItem('tb-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { }
    shell(); themeIcon(); badge();
    window.addEventListener('hashchange', function () { TB.close(); TB.render(); });
    TB.render();
    setTimeout(function () {
      var seen; try { seen = sessionStorage.getItem('tb-tour'); } catch (e) { }
      if (seen) return;
      var t = document.createElement('div'); t.className = 'tour'; t.innerHTML = '<span><b>Explore freely.</b> Everything is clickable — press <kbd>⌘K</kbd> to search.</span><button class="btn dark sm">Got it</button>';
      document.body.appendChild(t); t.querySelector('button').onclick = function () { t.remove(); try { sessionStorage.setItem('tb-tour', '1'); } catch (e) { } };
      setTimeout(function () { t.remove(); }, 12000);
    }, 1200);
    setTimeout(liveTick, 14000); schedule();
  };
})();
