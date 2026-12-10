/* TRACE Bail demo — dashboard, bonds, bond record, new-bond wizard. */
(function () {
  'use strict';
  var TB = window.TB, D = TB.D, ic = TB.ic, esc = TB.esc, money = TB.money, $ = TB.$, $$ = TB.$$, A = TB.actions;
  var S = TB.state;

  function active() { return D.bonds.filter(function (b) { return b.status === 'Active'; }); }
  function sum(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  function courtOn(day) {
    var out = [];
    D.bonds.forEach(function (b) { if (b.status === 'Exonerated') return; b.courtDates.forEach(function (c) { if (TB.sameDay(c.date, day)) out.push({ b: b, c: c }); }); });
    return out.sort(function (a, z) { return parseT(a.c.time) - parseT(z.c.time); });
  }
  function parseT(t) { var m = t.match(/(\d+):(\d+) (AM|PM)/); var h = +m[1] % 12 + (m[3] === 'PM' ? 12 : 0); return h * 60 + +m[2]; }
  TB.courtOn = courtOn; TB.parseT = parseT;
  function monthLabels() { return D.months.map(function (m) { return { s: m.toLocaleDateString('en-US', { month: 'short' })[0], full: m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) }; }); }
  TB.monthLabels = monthLabels;

  /* ================= DASHBOARD ================= */
  S.period = S.period || 'Month';
  TB.views.dash = function () {
    var act = active(), now = new Date(), me = D.agents[0];
    var hr = now.getHours(), greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    var start = new Date(); start.setHours(0, 0, 0, 0);
    if (S.period === 'Week') start.setDate(start.getDate() - start.getDay());
    if (S.period === 'Month') start.setDate(1);
    var coll = sum(D.payments.filter(function (p) { return p.at >= start; }), function (p) { return p.amount; });
    var liab = sum(act, function (b) { return b.amount; });
    var missed = D.checkins.filter(function (c) { return c.status === 'Missed'; });
    var pastDue = act.filter(function (b) { return b.pastDue; });
    var waiting = D.docs.filter(function (d) { return d.status === 'Sent' || d.status === 'Viewed'; });
    var forf = D.bonds.filter(function (b) { return b.status === 'Forfeiture'; });
    var today = courtOn(D.today);
    var week = []; for (var i = 1; i < 8; i++) courtOn(D.day(i)).forEach(function (x) { week.push(x); });
    var newLeads = D.leads.filter(function (l) { return l.stage === 'New'; });

    var html = '<div class="head"><div><div class="eyebrow">' + esc(TB.dl(now)) + ' <i></i> All counties <i></i> <span class="live"><span class="live-dot"></span> Live</span></div><h1 class="title">' + greet + ', ' + esc(me.first) + '<span class="n">.</span></h1></div>' +
      '<div class="acts"><div class="seg" role="group" aria-label="Period">' + ['Today', 'Week', 'Month'].map(function (p) { return '<button data-act="period" data-p="' + p + '" class="' + (S.period === p ? 'on' : '') + '">' + p + '</button>'; }).join('') + '</div>' +
      '<button class="btn" data-act="exportDash">' + ic('download', 'sm') + '<span class="lbl">Export</span></button><a class="btn pri" href="#/new">' + ic('plus', 'sm') + 'New bond</a></div></div>';

    if (missed.length) html += '<div class="banner danger">' + ic('alert') + '<p><b>' + missed.length + ' defendants missed a check-in.</b> Reminders went out automatically and the assigned agents were notified.</p><a class="btn sm" href="#/checkins">Review</a></div>';

    html += '<div class="grid g4">' +
      kpi('Active bonds', act.length, '', '', '+6 vs last ' + S.period.toLowerCase(), true, [38, 40, 39, 42, 44, 43, 46, act.length]) +
      kpi('Total liability', liab, '$', '', 'across ' + D.sureties.length + ' sureties', null, [410, 430, 425, 470, 490, 505, 520, liab / 1000]) +
      kpi('Premium collected', coll, '$', '', (S.period === 'Today' ? 'since midnight' : S.period === 'Week' ? 'this week' : 'month to date') + ' · ' + D.payments.filter(function (p) { return p.at >= start; }).length + ' payments', true, [12, 14, 13, 17, 16, 19, 21, 24]) +
      kpi('Court appearance rate', 98.4, '', '%', '+0.3 pts vs last month', true, D.appearance.slice(-8), 1) + '</div>';

    html += '<div class="grid g-main mt">' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">Last 12 months</div><h2>Bonds written per month</h2></div><span class="chip ok">' + D.written[D.written.length - 2] + ' last month</span></div><div class="bd">' + TB.bars(D.written, monthLabels(), { label: 'Bonds written per month, last 12 months', fmt: function (v) { return v + ' bonds'; } }) + '</div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">Today · ' + today.length + ' hearings</div><h2>In court today</h2></div><a class="btn ghost sm" href="#/court">Calendar ' + ic('arrow', 'xs') + '</a></div><div class="bd"><ul class="list">' +
      (today.length ? today.slice(0, 5).map(function (x) { return '<li class="click" data-go="#/bonds/' + x.b.id + '"><span class="datebox today"><small>' + esc(x.c.time.replace(/:\d+/, '').replace(' ', '')) + '</small><b>' + x.c.time.split(':')[0] + '</b></span><div class="grow"><b>' + esc(x.b.def.name) + '</b><small>' + esc(x.c.type) + ' · ' + esc(x.c.court) + '</small></div><span class="chip ok" title="Confirmed by text reply">Confirmed</span></li>'; }).join('') : '<li class="muted">No hearings today.</li>') +
      '</ul></div></section></div>';

    html += '<div class="grid g3 mt">' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">Next 7 days</div><h2>Court this week</h2></div><span class="pill-n">' + week.length + '</span></div><div class="bd"><ul class="list">' +
      week.slice(0, 6).map(function (x) { return '<li class="click" data-go="#/bonds/' + x.b.id + '"><span class="datebox"><small>' + x.c.date.toLocaleDateString('en-US', { weekday: 'short' }) + '</small><b>' + x.c.date.getDate() + '</b></span><div class="grow"><b>' + esc(x.b.def.name) + '</b><small>' + esc(x.c.time) + ' · ' + esc(x.c.court) + '</small></div></li>'; }).join('') + '</ul></div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">Needs attention</div><h2>Before it costs you</h2></div></div><div class="bd"><ul class="list">' +
      att('pin', 'Missed check-ins', missed.length + ' defendants', '#/checkins', 'bad') +
      att('card', 'Past-due payments', pastDue.length + ' plans · ' + money(sum(pastDue, function (b) { return b.balance; })), '#/payments?tab=pastdue', 'warn') +
      att('pen', 'Awaiting signature', waiting.length + ' documents', '#/documents?tab=awaiting', 'warn') +
      att('shield', 'Forfeitures open', forf.length + ' bonds · ' + money(sum(forf, function (b) { return b.amount; })), '#/risk', 'bad') +
      att('leads', 'New leads', newLeads.length + ' waiting for a call back', '#/leads', 'hot') +
      '</ul></div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow"><span class="live-dot"></span> Live</div><h2>Latest activity</h2></div></div><div class="bd"><ul class="list feed" id="feed">' + D.feed.slice(0, 7).map(function (f) { return '<li>' + TB.feedLi(f) + '</li>'; }).join('') + '</ul></div></section></div>';

    var byPost = function (a, b) { return b.posted - a.posted; }; var recent = D.bonds.filter(function (b) { return b.status === 'Pending'; }).sort(byPost).slice(0, 2).concat(D.bonds.filter(function (b) { return b.status === 'Active' || b.status === 'Forfeiture'; }).sort(byPost).slice(0, 4));
    html += '<div class="grid g-main mt"><section><div class="split" style="margin-bottom:12px"><h2>Recent bonds</h2><a class="btn ghost sm" href="#/bonds">All bonds ' + ic('arrow', 'xs') + '</a></div><div class="tbl-wrap"><table class="tbl" style="min-width:520px"><thead><tr><th>Bond</th><th>Defendant</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>' +
      recent.map(function (b) { return '<tr class="click' + (b.status === 'Forfeiture' ? ' flag' : '') + '" data-go="#/bonds/' + b.id + '"><td class="mono">' + b.id + '</td><td><div class="who">' + TB.av(b.def.name, 'sm') + '<div><b>' + esc(b.def.name) + '</b><small>' + esc(b.charges[0].d) + '</small></div></div></td><td>' + TB.statusChip(b.status) + '</td><td class="r mono">' + money(b.amount) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">On call now</div><h2>Who picks up tonight</h2></div><a class="btn ghost sm" href="#/team">Schedule</a></div><div class="bd"><ul class="list">' +
      D.agents.map(function (a) { return '<li>' + TB.av(a.name, 'sm') + '<div class="grow"><b>' + esc(a.name) + '</b><small>' + esc(a.role) + '</small></div>' + (a.onCall ? '<span class="chip ok">On call</span>' : '<span class="chip mute">Off</span>') + '</li>'; }).join('') + '</ul></div></section></div>';

    return { title: 'Dashboard', crumbs: [[D.agency.short, '#/'], ['Dashboard']], html: html, mount: function () { TB.onLive = function (k) { if (TB.cur === 'dash' && k !== 'reply') { /* feed updates itself */ } }; } };
  };
  function kpi(lbl, v, pre, suf, dl, up, spark, dec) {
    var shown = pre === '$' && v >= 100000 ? money(v, true) : (pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf);
    var count = pre === '$' && v >= 100000 ? '' : ' data-count="' + v + '" data-pre="' + pre + '" data-suf="' + suf + '" data-dec="' + (dec || 0) + '"';
    return '<div class="card kpi"><div class="lbl">' + esc(lbl) + '</div><div class="val num"' + count + '>' + shown + '</div><div class="dl">' + (up === true ? '<span class="up">' + ic('up', 'xs') + '</span>' : up === false ? '<span class="down">' + ic('down', 'xs') + '</span>' : '') + esc(dl) + '</div>' + TB.spark(spark) + '</div>';
  }
  TB.kpi = kpi;
  function att(i, t, s, h, tone) { return '<li class="click" data-go="' + h + '"><span class="av sm" style="border-radius:var(--r)">' + ic(i, 'xs') + '</span><div class="grow"><b>' + t + '</b><small>' + esc(s) + '</small></div><span class="chip ' + tone + ' plain">' + s.split(' ')[0] + '</span>' + ic('chevr', 'sm') + '</li>'; }
  A.period = function (el) { S.period = el.getAttribute('data-p'); TB.render(true); };
  A.exportDash = function () { TB.toast('Report exported', 'Dashboard summary saved as PDF (demo).'); };

  /* ================= BONDS LIST ================= */
  S.bl = S.bl || { status: 'Active', q: '', county: '', agent: '', sort: 'court', dir: 1, page: 0, sel: {} };
  var PER = 12;
  function filtered() {
    var f = S.bl, q = f.q.toLowerCase();
    var rows = D.bonds.filter(function (b) {
      if (f.status !== 'All' && b.status !== f.status) return false;
      if (f.county && b.county !== f.county) return false;
      if (f.agent && b.agent.id !== f.agent) return false;
      if (q && (b.def.name + ' ' + b.id + ' ' + b.charges.map(function (c) { return c.d; }).join(' ') + ' ' + b.cosigners.map(function (c) { return c.name; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var key = { court: function (b) { var n = TB.nextCourt(b); return n ? n.date.getTime() : 9e15; }, amount: function (b) { return b.amount; }, risk: function (b) { return b.risk; }, name: function (b) { return b.def.last; }, posted: function (b) { return b.posted.getTime(); }, balance: function (b) { return b.balance; } }[f.sort];
    rows.sort(function (a, b) { var x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * f.dir; });
    return rows;
  }
  function th(k, l, r) { var on = S.bl.sort === k; return '<th class="' + (r ? 'r' : '') + '" aria-sort="' + (on ? (S.bl.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button data-act="sort" data-k="' + k + '">' + l + (on ? ic(S.bl.dir > 0 ? 'chevu' : 'chevd', 'xs') : '') + '</button></th>'; }
  function tableHtml() {
    var rows = filtered(), f = S.bl, pages = Math.max(1, Math.ceil(rows.length / PER)); if (f.page >= pages) f.page = pages - 1;
    var slice = rows.slice(f.page * PER, f.page * PER + PER), nsel = Object.keys(f.sel).length;
    var all = slice.length && slice.every(function (b) { return f.sel[b.id]; });
    var h = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:36px"><input type="checkbox" data-act="selAll" aria-label="Select all on page"' + (all ? ' checked' : '') + '></th>' + th('posted', 'Bond') + th('name', 'Defendant') + th('amount', 'Bond amount', 1) + th('balance', 'Premium balance') + th('court', 'Next court') + '<th>Check-in</th><th>Agent</th>' + th('risk', 'Risk') + '<th>Status</th></tr></thead><tbody>';
    if (!slice.length) h += '<tr><td colspan="10"><div class="empty">' + TB.cst('empty') + 'No bonds match these filters.<br><button class="btn sm mt" data-act="clearFilters">Clear filters</button></div></td></tr>';
    slice.forEach(function (b) {
      var n = TB.nextCourt(b), paid = b.premium ? b.collected / b.premium : 1;
      var lc = b.lastCheck ? TB.daysFrom(b.lastCheck) : null;
      h += '<tr class="click' + (f.sel[b.id] ? ' sel' : '') + (b.status === 'Forfeiture' || (lc != null && lc < -8) ? ' flag' : '') + '" data-go="#/bonds/' + b.id + '"><td><input type="checkbox" data-act="sel" data-id="' + b.id + '" aria-label="Select ' + esc(b.def.name) + '"' + (f.sel[b.id] ? ' checked' : '') + '></td>' +
        '<td><b class="mono" style="font-weight:500">' + b.id + '</b><br><small class="muted">' + TB.d(b.posted) + ' · ' + esc(b.county) + '</small></td>' +
        '<td><div class="who">' + TB.av(b.def.name, 'sm') + '<div><b>' + esc(b.def.name) + (b.def.lang === 'ES' ? ' <span class="tag">ES</span>' : '') + '</b><small>' + esc(b.charges[0].d) + (b.charges.length > 1 ? ' +' + (b.charges.length - 1) : '') + '</small></div></div></td>' +
        '<td class="r mono">' + money(b.amount) + '</td>' +
        '<td style="min-width:150px"><div class="split" style="font-size:12.5px"><span class="mono">' + (b.balance ? money(b.balance) + ' due' : 'Paid') + '</span>' + (b.pastDue ? '<span class="chip bad plain" style="height:20px">Past due</span>' : '') + '</div><div class="meter" style="margin-top:6px"><i class="' + (b.pastDue ? 'bad' : paid >= 1 ? 'ok' : '') + '" style="width:' + Math.round(paid * 100) + '%"></i></div></td>' +
        '<td>' + (n ? '<b style="font-weight:500">' + TB.when(n.date) + '</b><br><small class="muted">' + TB.d(n.date) + ' · ' + n.time + '</small>' : b.status === 'Forfeiture' ? '<span class="chip bad">Missed court</span>' : '<span class="faint">—</span>') + '</td>' +
        '<td>' + (lc == null ? '<span class="faint">—</span>' : lc < -8 ? '<span class="chip bad">Missed</span>' : '<span class="muted">' + TB.when(b.lastCheck) + '</span>') + '</td>' +
        '<td>' + TB.av(b.agent.name, 'sm') + '</td><td>' + TB.risk(b.risk) + '</td><td>' + TB.statusChip(b.status) + '</td></tr>';
    });
    h += '</tbody></table></div><div class="pager"><span>Showing ' + (rows.length ? f.page * PER + 1 : 0) + '–' + Math.min(rows.length, (f.page + 1) * PER) + ' of ' + rows.length + ' bonds</span><div class="row"><button class="btn sm" data-act="pg" data-d="-1"' + (f.page ? '' : ' disabled') + ' aria-label="Previous page">' + ic('chevl', 'sm') + '</button><span class="mono">' + (f.page + 1) + ' / ' + pages + '</span><button class="btn sm" data-act="pg" data-d="1"' + (f.page < pages - 1 ? '' : ' disabled') + ' aria-label="Next page">' + ic('chevr', 'sm') + '</button></div></div>';
    if (nsel) h += '<div class="bulk" role="region" aria-label="Bulk actions"><b>' + nsel + ' selected</b><button class="btn sm" data-act="bulkRemind">' + ic('msg', 'sm') + 'Text court reminder</button><button class="btn sm" data-act="bulkAssign">' + ic('user', 'sm') + 'Assign agent</button><button class="btn sm" data-act="exportCsv">' + ic('download', 'sm') + 'Export</button><button class="btn sm" data-act="selClear" aria-label="Clear selection">' + ic('x', 'sm') + '</button></div>';
    return h;
  }
  function redrawTable() { $('#bt').innerHTML = tableHtml(); $$('.fchip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-s') === S.bl.status); }); }
  TB.views.bonds = function () {
    var f = S.bl, counts = {}; D.bonds.forEach(function (b) { counts[b.status] = (counts[b.status] || 0) + 1; });
    var html = '<div class="head"><div><div class="eyebrow">' + D.bonds.length + ' bonds <i></i> ' + money(sum(active(), function (b) { return b.amount; }), true) + ' liability</div><h1 class="title">Bonds</h1></div><div class="acts"><button class="btn" data-act="import">' + ic('upload', 'sm') + '<span class="lbl">Import</span></button><button class="btn" data-act="exportCsv">' + ic('download', 'sm') + '<span class="lbl">Export CSV</span></button><a class="btn pri" href="#/new">' + ic('plus', 'sm') + 'New bond</a></div></div>' +
      '<div class="filters" role="group" aria-label="Status">' + ['All', 'Active', 'Pending', 'Forfeiture', 'Exonerated', 'Surrendered'].map(function (s) { return '<button class="fchip' + (f.status === s ? ' on' : '') + '" data-act="fstatus" data-s="' + s + '">' + s + ' <b>' + (s === 'All' ? D.bonds.length : counts[s] || 0) + '</b></button>'; }).join('') + '</div>' +
      '<div class="filters"><div class="inwrap" style="flex:1;min-width:220px;max-width:420px">' + ic('search', 'sm') + '<input class="input sm" id="bq" placeholder="Search name, bond #, charge or cosigner" value="' + esc(f.q) + '" aria-label="Search bonds"></div>' +
      '<select class="input sm" id="bcounty" style="width:auto" aria-label="County"><option value="">All counties</option>' + D.agency.counties.map(function (c) { return '<option' + (f.county === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<select class="input sm" id="bagent" style="width:auto" aria-label="Agent"><option value="">All agents</option>' + D.agents.slice(0, 3).map(function (a) { return '<option value="' + a.id + '"' + (f.agent === a.id ? ' selected' : '') + '>' + a.name + '</option>'; }).join('') + '</select></div>' +
      '<div id="bt">' + tableHtml() + '</div>';
    return { title: 'Bonds', crumbs: [[D.agency.short, '#/'], ['Bonds']], html: html, mount: function () {
      $('#bq').addEventListener('input', function (e) { S.bl.q = e.target.value; S.bl.page = 0; redrawTable(); });
      $('#bcounty').addEventListener('change', function (e) { S.bl.county = e.target.value; S.bl.page = 0; redrawTable(); });
      $('#bagent').addEventListener('change', function (e) { S.bl.agent = e.target.value; S.bl.page = 0; redrawTable(); });
    } };
  };
  A.fstatus = function (el) { S.bl.status = el.getAttribute('data-s'); S.bl.page = 0; redrawTable(); };
  A.sort = function (el) { var k = el.getAttribute('data-k'); if (S.bl.sort === k) S.bl.dir *= -1; else { S.bl.sort = k; S.bl.dir = k === 'amount' || k === 'risk' || k === 'posted' || k === 'balance' ? -1 : 1; } redrawTable(); };
  A.pg = function (el) { S.bl.page += +el.getAttribute('data-d'); redrawTable(); };
  A.sel = function (el, e) { e.stopPropagation(); var id = el.getAttribute('data-id'); if (S.bl.sel[id]) delete S.bl.sel[id]; else S.bl.sel[id] = 1; redrawTable(); };
  A.selAll = function () { var rows = filtered().slice(S.bl.page * PER, S.bl.page * PER + PER); var all = rows.every(function (b) { return S.bl.sel[b.id]; }); rows.forEach(function (b) { if (all) delete S.bl.sel[b.id]; else S.bl.sel[b.id] = 1; }); redrawTable(); };
  A.selClear = function () { S.bl.sel = {}; redrawTable(); };
  A.clearFilters = function () { S.bl.q = ''; S.bl.county = ''; S.bl.agent = ''; S.bl.status = 'All'; TB.render(true); };
  A.import = function () { TB.modal('Import bonds', 'Bring your existing book over from a spreadsheet or another system.', '<div class="sigpad" style="padding:36px;text-align:center">' + ic('upload', 'lg') + '<p><b>Drop a CSV or Excel file</b><br><span class="muted">or choose a file — we map the columns for you</span></p><button class="btn sm" data-act="fakeImport">Choose file</button></div><p class="muted" style="font-size:13px">During setup our team imports your open bonds, court dates and balances for you.</p>', '<button class="btn" data-act="close">Cancel</button>'); };
  A.fakeImport = function () { TB.close(); TB.toast('Import preview ready', '48 bonds, 61 court dates and 39 payment plans found (demo).'); };
  A.exportCsv = function () {
    var rows = filtered(); var csv = 'Bond,Defendant,Charge,County,Amount,Premium,Balance,Status,Next court\n' + rows.map(function (b) { var n = TB.nextCourt(b); return [b.id, b.def.name, '"' + b.charges[0].d + '"', b.county, b.amount, b.premium, b.balance, b.status, n ? TB.dy(n.date) : ''].join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'trace-bail-demo-bonds.csv'; a.click();
    TB.toast('Export ready', rows.length + ' bonds exported to CSV (sample data).');
  };
  A.bulkRemind = function () { var n = Object.keys(S.bl.sel).length; S.bl.sel = {}; redrawTable(); TB.toast('Court reminders sent', n + ' defendants and their cosigners were texted in their language.', { tone: 'g' }); };
  A.bulkAssign = function () {
    TB.modal('Assign agent', Object.keys(S.bl.sel).length + ' bonds selected', '<div class="choice">' + D.agents.slice(0, 3).map(function (a, i) { return '<button class="' + (i ? '' : 'on') + '" data-act="pickChoice">' + TB.av(a.name, 'sm') + '<b style="margin-top:6px">' + a.name + '</b><small>' + a.role + '</small></button>'; }).join('') + '</div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doAssign">Assign</button>');
  };
  A.pickChoice = function (el) { $$('button', el.parentNode).forEach(function (b) { b.classList.remove('on'); }); el.classList.add('on'); };
  A.doAssign = function () { var n = Object.keys(S.bl.sel).length; S.bl.sel = {}; TB.close(); redrawTable(); TB.toast('Bonds reassigned', n + ' bonds moved. The agent was notified.'); };

  /* ================= BOND RECORD ================= */
  TB.views.bond = function (r) {
    var b = TB.bond(r.id); if (!b) return { title: 'Not found', crumbs: [['Bonds', '#/bonds'], ['Not found']], html: '<div class="empty">' + TB.cst('x') + 'That bond does not exist in the demo.<br><a class="btn mt" href="#/bonds">Back to bonds</a></div>' };
    var tab = r.q.tab || 'overview', n = TB.nextCourt(b);
    var stage = { Pending: 1, Active: n ? 4 : 3, Forfeiture: 4, Exonerated: 5, Surrendered: 4 }[b.status];
    var payN = D.payments.filter(function (p) { return p.bond === b; }).length, docN = D.docs.filter(function (d) { return d.bond === b; }).length;
    var html = '<div class="head"><div class="profile">' + TB.av(b.def.name, 'xl') + '<div><div class="eyebrow">' + b.id + ' <i></i> ' + esc(b.county) + ' County <i></i> Posted ' + TB.dy(b.posted) + '</div><h1 class="title" style="margin-top:6px">' + esc(b.def.name) + '</h1><div class="meta">' + TB.statusChip(b.status) + '<span class="tag">' + (b.def.lang === 'ES' ? 'Spanish' : 'English') + '</span><span class="tag">SPN ' + b.def.spn + '</span>' + (b.pastDue ? '<span class="chip bad">Payment past due</span>' : '') + '<span class="chip plain mute">Risk ' + b.risk + '</span></div></div></div>' +
      '<div class="acts"><button class="btn" data-act="remind" data-id="' + b.id + '">' + ic('msg', 'sm') + '<span class="lbl">Text reminder</span></button><button class="btn" data-act="pay" data-id="' + b.id + '">' + ic('card', 'sm') + '<span class="lbl">Record payment</span></button><button class="btn" data-act="bondMore" data-id="' + b.id + '" aria-label="More actions">' + ic('more', 'sm') + '</button><button class="btn pri" data-act="sendDoc" data-id="' + b.id + '">' + ic('pen', 'sm') + 'Send for e-sign</button></div></div>' +
      '<div class="card pad"><div class="steps" aria-label="Bond stage">' + ['Lead', 'Paperwork', 'Posted', 'Released', 'In court', 'Exonerated'].map(function (s, i) { return '<div class="st ' + (i < stage ? 'done' : i === stage ? 'cur' : '') + '"><i></i>' + s + '</div>'; }).join('') + '</div></div>' +
      '<div class="facts">' + [['Bond amount', money(b.amount)], ['Premium', money(b.premium)], ['Collected', money(b.collected)], ['Balance', b.balance ? money(b.balance) : 'Paid in full'], ['Next court', n ? TB.d(n.date) + ' · ' + n.time : '—'], ['Power #', b.power], ['Surety', b.surety.name.split(' ').slice(0, 2).join(' ')], ['Agent', b.agent.first]].map(function (f) { return '<div><small>' + f[0] + '</small><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="tabs" role="tablist">' + [['overview', 'Overview'], ['court', 'Court dates', b.courtDates.length], ['checkins', 'Check-ins'], ['payments', 'Payments', payN], ['documents', 'Documents', docN], ['activity', 'Activity']].map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '" data-go="#/bonds/' + b.id + '?tab=' + t[0] + '">' + t[1] + (t[2] != null ? ' <span class="ct">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<div id="tabBody">' + (BT[tab] || BT.overview)(b) + '</div>';
    return { title: b.def.name, crumbs: [[D.agency.short, '#/'], ['Bonds', '#/bonds'], [b.id]], html: html, mount: function (v) {
      var na = $('#noteAdd', v); if (na) na.addEventListener('submit', function (e) { e.preventDefault(); var t = $('#noteTxt', v).value.trim(); if (!t) return; b.notes.unshift({ by: D.agents[0].name, text: t, at: new Date() }); TB.toast('Note added', 'Visible to everyone on the team.'); TB.render(true); });
    } };
  };
  var BT = {};
  BT.overview = function (b) {
    var n = TB.nextCourt(b);
    var h = '<div class="grid g-side"><div class="grid" style="gap:16px">' +
      '<section class="card"><div class="hd"><h2>Defendant</h2><span class="tag">Booked into ' + esc(b.jail.name) + '</span></div><div class="bd"><dl class="kv"><dt>Full name</dt><dd>' + esc(b.def.name) + '</dd><dt>Date of birth</dt><dd class="mono">' + TB.dy(b.def.dob) + '</dd><dt>Phone</dt><dd class="mono">' + b.def.phone + '</dd><dt>Address</dt><dd>' + esc(b.def.addr) + '</dd><dt>Employer</dt><dd>' + esc(b.def.employer) + '</dd><dt>Language</dt><dd>' + (b.def.lang === 'ES' ? 'Spanish — all texts go out in Spanish' : 'English') + '</dd><dt>Check-ins</dt><dd>' + b.checkFreq + ' · app selfie + GPS</dd></dl></div></section>' +
      '<section class="card"><div class="hd"><h2>Charges</h2><span class="muted mono">Cause #' + b.cause + '</span></div><div class="bd"><ul class="list">' + b.charges.map(function (c) { return '<li><span class="tag">' + c.l + '</span><div class="grow"><b>' + esc(c.d) + '</b><small>' + esc(b.court) + '</small></div></li>'; }).join('') + '</ul></div></section>' +
      '<section class="card"><div class="hd"><h2>Cosigners</h2><button class="btn ghost sm" data-act="addCos">' + ic('plus', 'xs') + 'Add cosigner</button></div><div class="bd"><ul class="list">' + b.cosigners.map(function (c) { return '<li>' + TB.av(c.name) + '<div class="grow"><b>' + esc(c.name) + '</b><small>' + esc(c.rel) + ' · ' + esc(c.employer) + ' · <span class="mono">' + c.phone + '</span></small></div>' + (c.signed ? '<span class="chip ok">Signed</span>' : '<span class="chip warn">Not signed</span>') + '<button class="iconbtn" data-act="call" data-n="' + esc(c.name) + '" aria-label="Call ' + esc(c.name) + '">' + ic('phone', 'sm') + '</button><a class="iconbtn" href="#/messages" aria-label="Text ' + esc(c.name) + '">' + ic('msg', 'sm') + '</a></li>'; }).join('') + '</ul></div></section>' +
      '</div><div class="grid" style="gap:16px;align-content:start">';
    if (n) {
      var dl = TB.daysFrom(n.date);
      h += '<section class="card"><div class="hd"><div><div class="eyebrow">Next court date</div><h2>' + TB.dl(n.date) + '</h2></div></div><div class="bd"><p class="tight muted">' + esc(n.time) + ' · ' + esc(n.type) + '<br>' + esc(n.court) + '</p><div class="rem-line" aria-label="Reminder schedule"><div class="bar"></div>' +
        [[7, '7d'], [3, '3d'], [1, '1d'], [0, 'Court']].map(function (p, i) { var sent = dl < p[0] || (p[0] === 0 && dl === 0); return '<div class="pt' + (p[0] === 0 ? ' court' : '') + '" style="left:' + (8 + i * 28) + '%"><i style="' + (p[0] && !sent ? 'background:var(--surface);border:1.5px solid var(--ink)' : '') + '"></i>' + p[1] + '</div>'; }).join('') +
        '</div><p class="muted" style="font-size:12.5px;margin:10px 0 0">' + ic('check', 'xs') + ' Texts go to the defendant and every cosigner, in ' + (b.def.lang === 'ES' ? 'Spanish' : 'English') + '.</p></div></section>';
    } else if (b.status === 'Forfeiture') {
      h += '<section class="card" style="border-color:var(--danger)"><div class="hd"><div><div class="eyebrow" style="color:var(--danger)">Missed court</div><h2>Forfeiture in progress</h2></div></div><div class="bd"><p class="tight muted">The defendant missed ' + TB.dy(b.courtDates[b.courtDates.length - 1].date) + '. Recovery tasks are open.</p><a class="btn sm mt" href="#/risk">Open recovery plan</a></div></section>';
    }
    var factors = [];
    if (b.amount > 20000) factors.push(['Felony bond over $20K', 'warn']);
    if (b.pastDue) factors.push(['Payment past due', 'bad']);
    if (b.lastCheck && TB.daysFrom(b.lastCheck) < -8) factors.push(['Missed check-in', 'bad']);
    if (b.cosigners.length > 1) factors.push(['Two cosigners', 'ok']);
    if (b.def.employer !== 'Unemployed') factors.push(['Employed', 'ok']); else factors.push(['Unemployed', 'warn']);
    factors.push(['Local address', 'ok']);
    h += '<section class="card"><div class="hd"><div><div class="eyebrow">Risk score</div><h2>' + b.risk + ' <span class="muted" style="font-weight:400;font-size:14px">/ 100 · ' + (b.risk >= 60 ? 'High' : b.risk >= 35 ? 'Medium' : 'Low') + '</span></h2></div></div><div class="bd"><div class="meter"><i class="' + (b.risk >= 60 ? 'bad' : b.risk >= 35 ? 'warn' : 'ok') + '" style="width:' + b.risk + '%"></i></div><div class="row mt" style="flex-wrap:wrap;gap:6px">' + factors.map(function (f) { return '<span class="chip ' + f[1] + '">' + f[0] + '</span>'; }).join('') + '</div></div></section>';
    if (b.collateral) h += '<section class="card"><div class="hd"><h2>Collateral</h2><span class="chip ok">Held</span></div><div class="bd"><p class="tight">' + esc(b.collateral) + '</p><small class="muted">Receipt signed ' + TB.dy(b.posted) + '</small></div></section>';
    h += '<section class="card"><div class="hd"><h2>Notes</h2></div><div class="bd"><form id="noteAdd" class="row" style="align-items:flex-start"><textarea id="noteTxt" class="input" style="min-height:44px;height:44px" placeholder="Add a note for the team…" aria-label="Add a note"></textarea><button class="btn dark">Add</button></form><ul class="list mt">' +
      b.notes.concat([{ by: b.agent.name, text: 'Cosigner confirmed employment and address by phone.', at: new Date(b.posted.getTime() + 3600000) }]).map(function (x) { return '<li style="align-items:flex-start">' + TB.av(x.by, 'sm') + '<div class="grow" style="white-space:normal"><b>' + esc(x.by) + ' <span class="time">' + TB.rel(x.at) + '</span></b><span style="font-size:13.5px">' + esc(x.text) + '</span></div></li>'; }).join('') + '</ul></div></section></div></div>';
    return h;
  };
  BT.court = function (b) {
    return '<div class="split" style="margin-bottom:12px"><p class="muted tight">Every setting for cause #' + b.cause + ' in ' + esc(b.court) + '.</p><button class="btn sm" data-act="addCourt" data-id="' + b.id + '">' + ic('plus', 'xs') + 'Add court date</button></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Time</th><th>Setting</th><th>Court</th><th>Reminders</th><th>Result</th></tr></thead><tbody>' +
      b.courtDates.slice().reverse().map(function (c) { var fut = TB.daysFrom(c.date) >= 0; return '<tr><td><b style="font-weight:500">' + TB.dw(c.date) + '</b><br><small class="muted">' + TB.when(c.date) + '</small></td><td class="mono">' + c.time + '</td><td>' + esc(c.type) + '</td><td class="muted">' + esc(c.court) + '</td><td>' + (fut ? '<span class="chip info">' + (TB.daysFrom(c.date) <= 7 ? '2 of 4 sent' : 'Scheduled') + '</span>' : '<span class="chip ok">4 of 4 sent</span>') + '</td><td>' + TB.statusChip(c.status) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };
  BT.checkins = function (b) {
    if (!b.lastCheck) return '<div class="empty">' + TB.cst(b.id) + 'Check-ins start once the defendant is released.</div>';
    var rows = [], step = b.checkFreq === 'Weekly' ? 7 : 14, d = new Date(b.lastCheck), missed = TB.daysFrom(b.lastCheck) < -8;
    for (var i = 0; i < 6 && d > b.posted; i++) { rows.push({ at: new Date(d), m: i % 3 === 2 ? 'Text reply' : 'App · selfie + GPS', ok: true }); d = new Date(d.getTime() - step * 86400000); }
    return '<div class="grid g-side"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Method</th><th>Location</th><th>Result</th></tr></thead><tbody>' +
      (missed ? '<tr class="flag"><td><b style="font-weight:500">Due ' + TB.d(new Date(b.lastCheck.getTime() + step * 86400000)) + '</b></td><td class="muted">Reminder sent ×3</td><td class="muted">—</td><td><span class="chip bad">Missed</span></td></tr>' : '') +
      rows.map(function (r) { return '<tr><td><b style="font-weight:500">' + TB.dw(r.at) + '</b><br><small class="muted">' + TB.t(r.at) + '</small></td><td>' + r.m + '</td><td class="muted">' + (r.m.indexOf('GPS') > -1 ? esc(b.def.addr.split(', ').slice(1, 2).join('')) + ', TX · ±12 m' : '—') + '</td><td><span class="chip ok">On time</span></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<section class="card pad"><div class="eyebrow">Schedule</div><h2 style="margin:6px 0 12px">' + b.checkFreq + ' check-in</h2><p class="muted tight" style="font-size:13.5px">The defendant gets a text with a link. They take a selfie, the app records GPS, and the agent is alerted if it is late.</p><button class="btn block mt" data-act="reqCheckin" data-id="' + b.id + '">' + ic('send', 'sm') + 'Request a check-in now</button><button class="btn ghost block mt" data-act="logCheckin" data-id="' + b.id + '">Log an office visit</button></section></div>';
  };
  BT.payments = function (b) {
    var ps = D.payments.filter(function (p) { return p.bond === b; });
    var plan = b.plan && b.balance > 0 ? b.plan : null, rows = '';
    if (plan) { var d = new Date(plan.next), left = b.balance; for (var i = 0; i < 4 && left > 0; i++) { var a = Math.min(left, plan.amount); rows += '<li><span class="datebox' + (i === 0 && b.pastDue ? ' today' : '') + '"><small>' + d.toLocaleDateString('en-US', { month: 'short' }) + '</small><b>' + d.getDate() + '</b></span><div class="grow"><b class="mono">' + money(a) + '</b><small>' + (i === 0 && b.pastDue ? 'Past due · reminder sent' : 'Auto-reminder 2 days before') + '</small></div>' + (i === 0 && b.pastDue ? '<span class="chip bad">Past due</span>' : '<span class="chip mute">Upcoming</span>') + '</li>'; left -= a; d = new Date(d.getTime() + (plan.freq === 'Weekly' ? 7 : plan.freq === 'Bi-weekly' ? 14 : 30) * 86400000); } }
    return '<div class="grid g-side"><div><div class="split" style="margin-bottom:12px"><h2>Payment history</h2><button class="btn sm" data-act="payLink" data-id="' + b.id + '">' + ic('link', 'xs') + 'Text a pay link</button></div><div class="tbl-wrap"><table class="tbl" style="min-width:560px"><thead><tr><th>Date</th><th>Paid by</th><th>Method</th><th>Type</th><th class="r">Amount</th></tr></thead><tbody>' +
      (ps.length ? ps.map(function (p) { return '<tr><td>' + TB.dy(p.at) + '<br><small class="muted mono">' + p.id + '</small></td><td>' + esc(p.by) + '</td><td><span class="tag">' + p.method + '</span></td><td class="muted">' + p.kind + '</td><td class="r mono">' + money(p.amount) + '</td></tr>'; }).join('') : '<tr><td colspan="5"><div class="empty">No payments yet.</div></td></tr>') + '</tbody></table></div></div>' +
      '<section class="card pad"><div class="eyebrow">Premium</div><div class="split" style="margin:8px 0"><b class="num" style="font-size:26px">' + money(b.collected) + '</b><span class="muted">of ' + money(b.premium) + '</span></div><div class="meter"><i class="' + (b.pastDue ? 'bad' : 'ok') + '" style="width:' + Math.round(100 * b.collected / b.premium) + '%"></i></div>' +
      (plan ? '<div class="divider"></div><div class="split"><h3>Payment plan</h3><span class="tag">' + plan.freq + '</span></div><p class="muted" style="font-size:13px">' + money(plan.amount) + ' per installment · card on file</p><ul class="list">' + rows + '</ul>' : '<p class="muted mt">Paid in full. Receipt texted to ' + esc(b.cosigners[0].name) + '.</p>') +
      '<button class="btn dark block mt" data-act="pay" data-id="' + b.id + '">' + ic('card', 'sm') + 'Record payment</button></section></div>';
  };
  BT.documents = function (b) {
    var ds = D.docs.filter(function (d) { return d.bond === b; });
    var base = [{ tpl: D.templates[0], signer: b.cosigners[0].name, status: b.status === 'Pending' ? 'Sent' : 'Completed', sent: b.posted }, { tpl: D.templates[1], signer: b.def.name, status: 'Completed', sent: b.posted }].concat(b.plan ? [{ tpl: D.templates[2], signer: b.cosigners[0].name, status: 'Completed', sent: b.posted }] : []);
    var all = ds.concat(base.filter(function (x) { return !ds.some(function (d) { return d.tpl === x.tpl; }); }));
    return '<div class="split" style="margin-bottom:12px"><p class="muted tight">Signed on a phone, stored with a full audit trail.</p><button class="btn sm" data-act="sendDoc" data-id="' + b.id + '">' + ic('pen', 'xs') + 'Send document</button></div><ul class="list card" style="padding:4px 20px">' +
      all.map(function (d) { return '<li class="click" data-act="previewDoc" data-tpl="' + d.tpl.id + '" data-id="' + b.id + '" data-signer="' + esc(d.signer) + '" data-status="' + d.status + '" style="margin:0;padding-inline:0"><span class="av" style="border-radius:var(--r)">' + ic('doc', 'sm') + '</span><div class="grow"><b>' + d.tpl.name + '</b><small>' + esc(d.signer) + ' · ' + d.tpl.pages + ' pages · sent ' + TB.d(d.sent) + '</small></div>' + TB.statusChip(d.status) + ic('chevr', 'sm') + '</li>'; }).join('') + '</ul>';
  };
  BT.activity = function (b) {
    var ev = [{ at: b.posted, t: 'v', h: '<b>Bond posted</b> at ' + esc(b.jail.name), s: 'Power ' + b.power + ' · ' + esc(b.surety.name) + ' · by ' + esc(b.agent.name) }];
    ev.push({ at: new Date(b.posted.getTime() - 5400000), t: '', h: '<b>Lead created</b> by the AI assistant', s: esc(b.cosigners[0].name) + ' asked for help at ' + TB.t(new Date(b.posted.getTime() - 5400000)) });
    ev.push({ at: new Date(b.posted.getTime() - 2400000), t: 'g', h: '<b>Indemnity agreement signed</b> by ' + esc(b.cosigners[0].name), s: 'Signed on iPhone · IP logged · 4 pages' });
    if (b.status !== 'Pending') ev.push({ at: new Date(b.posted.getTime() + 5 * 3600000), t: 'g', h: '<b>Released</b> from ' + esc(b.jail.name), s: 'Cosigner notified by text' });
    D.payments.filter(function (p) { return p.bond === b; }).forEach(function (p) { ev.push({ at: p.at, t: 'g', h: '<b>' + money(p.amount) + ' payment</b> by ' + p.method, s: esc(p.by) }); });
    b.courtDates.forEach(function (c) { if (c.date < new Date()) ev.push({ at: c.date, t: c.status === 'Missed' ? 'r' : '', h: '<b>' + esc(c.type) + '</b> · ' + (c.status === 'Missed' ? 'missed' : 'appeared'), s: esc(c.court) }); });
    b.notes.forEach(function (n) { ev.push({ at: n.at, t: '', h: '<b>Note</b> by ' + esc(n.by), s: esc(n.text) }); });
    ev.sort(function (a, z) { return z.at - a.at; });
    return '<section class="card pad" style="max-width:760px"><ul class="timeline">' + ev.map(function (e) { return '<li class="' + e.t + '"><span class="time">' + TB.dy(e.at) + ' · ' + TB.t(e.at) + '</span><div>' + e.h + '</div><small>' + e.s + '</small></li>'; }).join('') + '</ul></section>';
  };

  /* bond actions */
  TB.tplText = function (k, lang, b) {
    var n = b ? TB.nextCourt(b) : null, first = b ? b.def.first : 'there', when = n ? TB.dw(n.date) + ', ' + n.time : 'your next date', court = b ? b.court : 'court';
    var T = {
      court: { EN: 'Hi ' + first + ', this is ' + D.agency.name + '. Reminder: court on ' + when + ' at ' + court + '. Arrive 30 min early. Reply C to confirm.', ES: 'Hola ' + first + ', le saluda ' + D.agency.name + '. Recordatorio: corte el ' + when + ' en ' + court + '. Llegue 30 min antes. Responda C para confirmar.' },
      pay: { EN: 'Hi, your bond payment of ' + (b && b.plan ? money(b.plan.amount) : '$100') + ' is due. Pay by card or Zelle: ironwood.bail/pay', ES: 'Hola, su pago de fianza de ' + (b && b.plan ? money(b.plan.amount) : '$100') + ' está pendiente. Pague con tarjeta o Zelle: ironwood.bail/pay' },
      checkin: { EN: 'Time for your check-in. Tap the link and take a selfie: ironwood.bail/checkin', ES: 'Es hora de su registro. Toque el enlace y tome una selfie: ironwood.bail/checkin' },
      release: { EN: 'Good news: the bond is posted. Release usually takes ' + (b ? b.jail.release : '4–8 h') + '. We will text you when they are out.', ES: 'Buenas noticias: la fianza fue depositada. La liberación suele tardar ' + (b ? b.jail.release : '4–8 h') + '. Le avisaremos por mensaje.' }
    };
    return T[k][lang];
  };
  A.remind = function (el) {
    var b = TB.bond(el.getAttribute('data-id')); var lang = b.def.lang;
    TB.modal('Text a reminder', 'Goes out from your agency number. Replies land in Messages.', '<div class="field"><span class="lbl-s">Template</span><div class="seg" id="tplSeg">' + [['court', 'Court date'], ['pay', 'Payment'], ['checkin', 'Check-in']].map(function (t, i) { return '<button class="' + (i ? '' : 'on') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div><div class="row mt" style="justify-content:space-between"><span class="lbl-s">Message</span><div class="seg" id="langSeg"><button class="' + (lang === 'EN' ? 'on' : '') + '" data-l="EN">English</button><button class="' + (lang === 'ES' ? 'on' : '') + '" data-l="ES">Español</button></div></div><textarea class="input mt" id="remTxt" rows="4" style="min-height:110px">' + esc(TB.tplText('court', lang, b)) + '</textarea><div class="mt"><span class="lbl-s">Send to</span><label class="check mt"><input type="checkbox" checked> ' + esc(b.def.name) + ' <span class="muted mono">' + b.def.phone + '</span></label>' + b.cosigners.map(function (c) { return '<label class="check mt"><input type="checkbox" checked> ' + esc(c.name) + ' <span class="muted">(' + c.rel + ')</span></label>'; }).join('') + '</div>',
      '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doRemind" data-id="' + b.id + '">' + ic('send', 'sm') + 'Send text</button>');
    var t = 'court', l = lang;
    function upd() { $('#remTxt').value = TB.tplText(t, l, b); }
    $('#tplSeg').addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; t = x.getAttribute('data-t'); $$('#tplSeg button').forEach(function (y) { y.classList.toggle('on', y === x); }); upd(); });
    $('#langSeg').addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; l = x.getAttribute('data-l'); $$('#langSeg button').forEach(function (y) { y.classList.toggle('on', y === x); }); upd(); });
  };
  A.doRemind = function (el) { var b = TB.bond(el.getAttribute('data-id')); var n = $$('.modal input[type=checkbox]:checked').length; TB.close(); TB.toast('Text sent to ' + n + ' people', 'Delivered. Replies will show up in Messages.', { tone: 'g', href: '#/messages', cta: 'Open messages' }); TB.pushFeed('k', '<b>Reminder texted</b> for ' + esc(b.def.name)); };
  A.call = function (el) { TB.toast('Calling ' + el.getAttribute('data-n') + '…', 'Calls go through your agency number and are logged on the bond.'); };
  A.addCos = function () { TB.modal('Add cosigner', 'They get the indemnity agreement by text to sign on their phone.', '<div class="fgrid"><div class="field"><label for="cn">Full name</label><input class="input" id="cn" placeholder="e.g. Rosa Martinez"></div><div class="field"><label for="cr">Relationship</label><select class="input" id="cr">' + D.rels.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></div><div class="field"><label for="cp">Mobile</label><input class="input" id="cp" placeholder="(713) 555-0100"></div><div class="field"><label for="ce">Employer</label><input class="input" id="ce" placeholder="Employer"></div></div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doAddCos">Add & send agreement</button>'); };
  A.doAddCos = function () {
    var b = TB.bond(TB.parse().id); var nm = $('#cn').value.trim() || 'Rosa Martinez';
    b.cosigners.push({ name: nm, first: nm.split(' ')[0], rel: $('#cr').value, phone: $('#cp').value || '(713) 555-0109', signed: false, employer: $('#ce').value || '—' });
    TB.close(); TB.render(true); TB.toast('Cosigner added', 'Indemnity agreement texted to ' + nm + '.', { tone: 'g' });
  };
  A.addCourt = function (el) {
    TB.modal('Add court date', 'Reminders are scheduled automatically.', '<div class="fgrid"><div class="field"><label for="acd">Date</label><input type="date" class="input" id="acd" value="' + D.day(21).toISOString().slice(0, 10) + '"></div><div class="field"><label for="act">Time</label><select class="input" id="act"><option>8:30 AM</option><option selected>9:00 AM</option><option>1:30 PM</option></select></div><div class="field full"><label for="acs">Setting</label><select class="input" id="acs"><option>Pre-trial</option><option>Status hearing</option><option>Docket call</option><option>Plea hearing</option><option>Trial</option></select></div></div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doAddCourt" data-id="' + el.getAttribute('data-id') + '">Add date</button>');
  };
  A.doAddCourt = function (el) { var b = TB.bond(el.getAttribute('data-id')); var v = $('#acd').value.split('-'); b.courtDates.push({ date: new Date(+v[0], +v[1] - 1, +v[2]), time: $('#act').value, type: $('#acs').value, court: b.court, status: 'Scheduled' }); b.courtDates.sort(function (a, z) { return a.date - z.date; }); TB.close(); TB.render(true); TB.toast('Court date added', '4 reminders scheduled for the defendant and cosigners.', { tone: 'g' }); };
  A.reqCheckin = function (el) { var b = TB.bond(el.getAttribute('data-id')); TB.toast('Check-in requested', 'Link texted to ' + b.def.name + '.'); setTimeout(function () { b.lastCheck = new Date(); D.checkins.unshift({ bond: b, at: new Date(), method: 'App · selfie + GPS', status: 'On time', x: 50, y: 50, due: D.day(7) }); TB.toast('Check-in received', b.def.name + ' checked in · selfie + GPS', { tone: 'g' }); if (TB.parse().id === b.id) TB.render(true); }, 5000); };
  A.logCheckin = function (el) { var b = TB.bond(el.getAttribute('data-id')); b.lastCheck = new Date(); TB.render(true); TB.toast('Office visit logged', 'Next check-in scheduled automatically.', { tone: 'g' }); };
  A.payLink = function (el) { var b = TB.bond(el.getAttribute('data-id')); TB.toast('Pay link texted', b.cosigners[0].name + ' can pay by card or Zelle from their phone.', { tone: 'g' }); };
  A.bondMore = function (el) {
    var b = TB.bond(el.getAttribute('data-id'));
    TB.modal('More actions', b.id + ' · ' + esc(b.def.name), '<ul class="list">' + [['pin', 'Request a check-in', 'reqCheckin'], ['gavel', 'Add a court date', 'addCourt'], ['print', 'Print bond packet', 'printPacket'], ['check', 'Mark exonerated', 'exonerate'], ['shield', 'Surrender defendant', 'surrender']].map(function (x) { return '<li class="click" data-act="' + x[2] + '" data-id="' + b.id + '">' + '<span class="av sm" style="border-radius:var(--r)">' + ic(x[0], 'xs') + '</span><div class="grow"><b>' + x[1] + '</b></div>' + ic('chevr', 'sm') + '</li>'; }).join('') + '</ul>');
  };
  A.printPacket = function () { TB.close(); TB.toast('Bond packet ready', 'Application, indemnity and receipt combined into one PDF (demo).'); };
  A.exonerate = function (el) {
    var b = TB.bond(el.getAttribute('data-id'));
    TB.modal('Mark exonerated?', 'The case is closed and the surety is off the bond.', '<ul class="list"><li>' + ic('check', 'sm') + '<div class="grow">Power ' + b.power + ' is returned to the surety report</div></li><li>' + ic('check', 'sm') + '<div class="grow">Reminders and check-ins stop</div></li>' + (b.collateral ? '<li>' + ic('check', 'sm') + '<div class="grow">Collateral release form is prepared</div></li>' : '') + '<li>' + ic('check', 'sm') + '<div class="grow">' + esc(b.cosigners[0].name) + ' gets a thank-you text with a review link</div></li></ul>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doExon" data-id="' + b.id + '">Mark exonerated</button>');
  };
  A.doExon = function (el) { var b = TB.bond(el.getAttribute('data-id')); b.status = 'Exonerated'; TB.close(); TB.render(true); TB.toast('Bond exonerated', b.id + ' closed. Review request sent.', { tone: 'g' }); TB.pushFeed('g', '<b>' + b.id + '</b> exonerated · ' + esc(b.def.name)); };
  A.surrender = function (el) { var b = TB.bond(el.getAttribute('data-id')); TB.modal('Surrender defendant?', 'Use this when you need to go off the bond.', '<div class="field"><label for="sr">Reason</label><select class="input" id="sr"><option>Missed check-ins</option><option>Cosigner withdrew</option><option>Payment default</option><option>New arrest</option></select></div><p class="muted" style="font-size:13px">The recovery agent is assigned and the surrender affidavit is prepared for signature.</p>', '<button class="btn" data-act="close">Cancel</button><button class="btn danger" data-act="doSurr" data-id="' + b.id + '">Start surrender</button>'); };
  A.doSurr = function (el) { var b = TB.bond(el.getAttribute('data-id')); b.status = 'Surrendered'; TB.close(); TB.render(true); TB.toast('Surrender started', 'Jorge Salinas was assigned. Affidavit ready to sign.'); };

  /* shared: record payment */
  A.pay = function (el) { TB.recordPayment(el && el.getAttribute('data-id') ? TB.bond(el.getAttribute('data-id')) : null); };
  TB.recordPayment = function (b) {
    var opts = D.bonds.filter(function (x) { return x.balance > 0; });
    if (!b) b = opts[0];
    TB.modal('Record a payment', 'Receipts are texted automatically.', '<div class="fgrid"><div class="field full"><label for="pb">Bond</label><select class="input" id="pb">' + opts.concat(opts.indexOf(b) < 0 ? [b] : []).map(function (x) { return '<option value="' + x.id + '"' + (x === b ? ' selected' : '') + '>' + x.id + ' · ' + esc(x.def.name) + ' · ' + money(x.balance) + ' due</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="pa">Amount</label><div class="inwrap"><span class="pre">$</span><input class="input mono" id="pa" inputmode="decimal" value="' + (b.plan ? Math.min(b.plan.amount, b.balance || b.plan.amount) : 100) + '"></div></div><div class="field"><label for="pd">Date</label><input class="input" type="date" id="pd" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
      '<div class="field full"><span class="lbl-s">Method</span><div class="choice" id="pm">' + [['Card', 'Visa ···· 4417 on file'], ['Zelle', 'Matched automatically'], ['Cash', 'Office receipt'], ['ACH', 'Bank transfer']].map(function (m, i) { return '<button class="' + (i ? '' : 'on') + '" data-act="pickChoice" data-m="' + m[0] + '"><b>' + m[0] + '</b><small>' + m[1] + '</small></button>'; }).join('') + '</div></div>' +
      '<label class="check full">' + '<input type="checkbox" checked> Text a receipt to the payer</label></div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doPay">' + ic('check', 'sm') + 'Record payment</button>');
  };
  A.doPay = function () {
    var b = TB.bond($('#pb').value), amt = Math.max(1, Math.round(parseFloat($('#pa').value) || 0)), m = ($('#pm .on') || {}).getAttribute ? $('#pm .on').getAttribute('data-m') : 'Card';
    D.payments.unshift({ id: 'PMT-' + (88600 + D.payments.length), bond: b, amount: amt, at: new Date(), method: m, by: b.cosigners[0].name, kind: 'Installment' });
    b.collected = Math.min(b.premium, b.collected + amt); b.balance = Math.max(0, b.premium - b.collected); if (!b.balance) b.pastDue = false; else if (b.pastDue && amt >= (b.plan ? b.plan.amount : 0)) b.pastDue = false;
    TB.close(); TB.render(true); TB.toast('Payment recorded · ' + money(amt), (b.balance ? money(b.balance) + ' left on ' : 'Paid in full · ') + b.id + '. Receipt texted.', { tone: 'g' });
    TB.pushFeed('g', '<b>' + esc(b.cosigners[0].name) + '</b> paid ' + money(amt) + ' by ' + m);
  };

  /* ================= NEW BOND WIZARD ================= */
  function blank() { return { step: 0, first: '', last: '', dob: '', phone: '', lang: 'EN', addr: '', jail: 'j1', booking: '', charges: [{ c: 0, amt: 2500 }], court: '', courtDate: D.day(18).toISOString().slice(0, 10), cos: [{ name: '', rel: 'Mother', phone: '', email: '', employer: '' }], rate: 10, down: null, freq: 'Bi-weekly', collateral: false, colDesc: '', send: { tp1: true, tp2: true, tp3: true }, via: 'Text message', done: null }; }
  var STEPS = [['Defendant', 'Who is in jail'], ['Charges & court', 'Bond amount and setting'], ['Cosigner', 'Who signs and pays'], ['Premium & plan', 'Down payment and installments'], ['Review & sign', 'Send paperwork to sign']];
  function W() { return S.wiz; }
  function amount() { return W().charges.reduce(function (s, c) { return s + (+c.amt || 0); }, 0); }
  function premium() { return Math.max(100, Math.round(amount() * W().rate / 100)); }
  function down() { var w = W(); return w.down == null ? Math.min(premium(), Math.round(premium() * 0.4 / 25) * 25) : Math.min(w.down, premium()); }
  function inst() { var left = premium() - down(); if (left <= 0) return null; var n = W().freq === 'Weekly' ? Math.ceil(left / 100) : W().freq === 'Bi-weekly' ? Math.ceil(left / 175) : Math.ceil(left / 300); n = Math.max(1, Math.min(n, 12)); return { n: n, each: Math.ceil(left / n) }; }
  function jailOf() { return D.jails.find(function (j) { return j.id === W().jail; }); }
  function summary() {
    var w = W(), i = inst(), j = jailOf();
    return '<section class="card pad summary"><div class="eyebrow">Bond summary</div><div class="tot mt">' + money(amount()) + '</div><small class="muted">total bond · ' + w.charges.length + ' charge' + (w.charges.length > 1 ? 's' : '') + '</small><div class="mt">' +
      line('Defendant', (w.first || w.last) ? esc(w.first + ' ' + w.last) : '—') + line('Jail', esc(j.name)) + line('Premium (' + w.rate + '%)', money(premium())) + line('Down today', money(down())) + line('Plan', i ? i.n + ' × ' + money(i.each) + ' ' + w.freq.toLowerCase() : 'Paid in full') + line('Cosigner', w.cos[0].name ? esc(w.cos[0].name) : '—') + line('Est. release', j.release) +
      '</div><p class="muted" style="font-size:12px;margin:14px 0 0">' + ic('lock', 'xs') + ' Sample data — nothing is saved or sent.</p></section>';
    function line(a, b) { return '<div class="line"><span>' + a + '</span><span style="text-align:end">' + b + '</span></div>'; }
  }
  function fld(k, l, ph, type, full) { return '<div class="field' + (full ? ' full' : '') + '"><label for="w_' + k + '">' + l + '</label><input class="input" id="w_' + k + '" data-w="' + k + '" type="' + (type || 'text') + '" placeholder="' + (ph || '') + '" value="' + esc(W()[k]) + '"></div>'; }
  function stepBody() {
    var w = W();
    if (w.step === 0) return '<h2>Defendant</h2><p class="muted">Who is in jail, and where. Use the jail booking number if you have it.</p><div class="fgrid mt">' + fld('first', 'First name', 'Luis') + fld('last', 'Last name', 'Hernandez') + fld('dob', 'Date of birth', '', 'date') + fld('phone', 'Mobile', '(713) 555-0100', 'tel') + fld('addr', 'Home address', 'Street, city', 'text', true) +
      '<div class="field"><span class="lbl-s">Language for texts</span><div class="seg" data-wseg="lang"><button class="' + (w.lang === 'EN' ? 'on' : '') + '" data-v="EN">English</button><button class="' + (w.lang === 'ES' ? 'on' : '') + '" data-v="ES">Español</button></div></div>' + fld('booking', 'Booking / SPN #', 'Optional') +
      '<div class="field full"><span class="lbl-s">Jail</span><div class="choice">' + D.jails.map(function (j) { return '<button class="' + (w.jail === j.id ? 'on' : '') + '" data-act="wJail" data-v="' + j.id + '"><b>' + j.name + '</b><small>' + j.county + ' County · release ' + j.release + '</small></button>'; }).join('') + '</div></div></div>';
    if (w.step === 1) return '<h2>Charges & court</h2><p class="muted">Add each charge with the bond amount set by the court.</p><div class="mt" id="chgs">' + w.charges.map(function (c, i) { return '<div class="fgrid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end;margin-bottom:10px"><div class="field"><label for="wc' + i + '">Charge</label><select class="input" id="wc' + i + '" data-wc="' + i + '">' + D.charges.map(function (x, k) { return '<option value="' + k + '"' + (k === +c.c ? ' selected' : '') + '>' + x.l + ' · ' + x.d + '</option>'; }).join('') + '</select></div><div class="field"><label for="wa' + i + '">Bond amount</label><div class="inwrap"><span class="pre">$</span><input class="input mono" id="wa' + i + '" data-wa="' + i + '" inputmode="numeric" value="' + c.amt + '"></div></div><button class="iconbtn" data-act="wDelCharge" data-i="' + i + '" aria-label="Remove charge"' + (w.charges.length < 2 ? ' disabled style="opacity:.3"' : '') + '>' + ic('trash', 'sm') + '</button></div>'; }).join('') + '</div><button class="btn sm" data-act="wAddCharge">' + ic('plus', 'xs') + 'Add charge</button>' +
      '<div class="divider"></div><div class="fgrid"><div class="field"><label for="w_court">Court</label><select class="input" id="w_court" data-w="court">' + D.courts[jailOf().county].map(function (c) { return '<option' + (w.court === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' + fld('courtDate', 'First court date', '', 'date') + '</div><p class="muted" style="font-size:13px">' + ic('clock', 'xs') + ' Reminders go out 7 days, 3 days, 1 day and the morning of court.</p>';
    if (w.step === 2) return '<h2>Cosigner</h2><p class="muted">The indemnitor who signs the agreement and pays the premium.</p>' + w.cos.map(function (c, i) { return '<div class="fgrid mt"' + (i ? ' style="border-top:1px solid var(--line);padding-top:16px"' : '') + '><div class="field"><label for="cn' + i + '">Full name</label><input class="input" id="cn' + i + '" data-cos="' + i + '" data-k="name" value="' + esc(c.name) + '" placeholder="Maria Hernandez"></div><div class="field"><label for="cr' + i + '">Relationship</label><select class="input" id="cr' + i + '" data-cos="' + i + '" data-k="rel">' + D.rels.map(function (r) { return '<option' + (c.rel === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div><div class="field"><label for="cp' + i + '">Mobile</label><input class="input" id="cp' + i + '" data-cos="' + i + '" data-k="phone" value="' + esc(c.phone) + '" placeholder="(713) 555-0100"></div><div class="field"><label for="ce' + i + '">Employer</label><input class="input" id="ce' + i + '" data-cos="' + i + '" data-k="employer" value="' + esc(c.employer) + '" placeholder="Employer"></div></div>'; }).join('') + (w.cos.length < 2 ? '<button class="btn sm mt" data-act="wAddCos">' + ic('plus', 'xs') + 'Add a second cosigner</button>' : '') + '<div class="banner info mt">' + ic('shield') + '<p>ID and selfie are collected when they sign — no office visit needed.</p></div>';
    if (w.step === 3) { var i = inst(); return '<h2>Premium & plan</h2><p class="muted">Premium is set by your agency rules. Choose what is paid today and the plan for the rest.</p><div class="fgrid mt"><div class="field"><span class="lbl-s">Premium rate</span><div class="seg" data-wseg="rate">' + [10, 12, 15].map(function (r) { return '<button class="' + (w.rate === r ? 'on' : '') + '" data-v="' + r + '">' + r + '%</button>'; }).join('') + '</div></div><div class="field"><span class="lbl-s">Premium</span><b class="num" style="font-size:24px">' + money(premium()) + '</b></div>' +
      '<div class="field full"><div class="split"><label for="wdown">Down payment today</label><b class="mono" id="downV">' + money(down()) + '</b></div><input type="range" id="wdown" min="0" max="' + premium() + '" step="25" value="' + down() + '"><div class="split muted" style="font-size:12px"><span>$0</span><span>' + money(premium()) + '</span></div></div>' +
      '<div class="field full"><span class="lbl-s">Installments</span><div class="choice">' + ['Weekly', 'Bi-weekly', 'Monthly'].map(function (f) { return '<button class="' + (w.freq === f ? 'on' : '') + '" data-act="wFreq" data-v="' + f + '"><b>' + f + '</b><small>Auto-charged · reminder 2 days before</small></button>'; }).join('') + '</div></div>' +
      '<div class="field full"><p class="tight" id="planTxt">' + (i ? '<b>' + i.n + ' payments of ' + money(i.each) + '</b> ' + w.freq.toLowerCase() + ', starting ' + TB.d(D.day(w.freq === 'Weekly' ? 7 : w.freq === 'Bi-weekly' ? 14 : 30)) + '.' : '<b>Paid in full today.</b>') + '</p></div>' +
      '<label class="check full"><input type="checkbox" id="wcol"' + (w.collateral ? ' checked' : '') + '> Collateral required</label>' + (w.collateral ? '<div class="field full">' + '<input class="input" data-w="colDesc" placeholder="e.g. 2019 Ford F-150 title" value="' + esc(w.colDesc) + '" aria-label="Collateral description"></div>' : '') + '</div>'; }
    if (w.step === 4) return '<h2>Review & sign</h2><p class="muted">Check the details, then send the paperwork. Cosigners sign on their phone in about two minutes.</p><div class="grid g2 mt"><div class="card pad"><div class="eyebrow">Defendant</div><p><b>' + esc((w.first + ' ' + w.last).trim() || '—') + '</b><br><span class="muted">' + esc(jailOf().full) + '<br>' + esc(w.court || D.courts[jailOf().county][0]) + '</span></p></div><div class="card pad"><div class="eyebrow">Cosigner</div><p><b>' + esc(w.cos[0].name || '—') + '</b><br><span class="muted">' + esc(w.cos[0].rel) + ' · ' + esc(w.cos[0].phone || 'no phone yet') + '</span></p></div></div>' +
      '<h3 class="mt2">Documents to send</h3><ul class="list">' + D.templates.slice(0, 3).map(function (t) { return '<li><label class="check grow"><input type="checkbox" data-send="' + t.id + '"' + (w.send[t.id] ? ' checked' : '') + '> <span><b style="font-weight:500">' + t.name + '</b><br><small class="muted">' + t.pages + ' pages · signed by the ' + t.who.toLowerCase() + '</small></span></label><button class="btn ghost sm" data-act="previewDoc" data-tpl="' + t.id + '">' + ic('eye', 'xs') + 'Preview</button></li>'; }).join('') + '</ul>' +
      '<div class="field mt"><span class="lbl-s">Send by</span><div class="seg" data-wseg="via">' + ['Text message', 'Email', 'Sign in office'].map(function (v) { return '<button class="' + (w.via === v ? 'on' : '') + '" data-v="' + v + '">' + v + '</button>'; }).join('') + '</div></div>';
  }
  TB.views.new = function (r) {
    if (S.wiz && S.wiz.done && S.showDone) return doneView();
    if (!S.wiz || S.wiz.done || r.q.fresh) S.wiz = blank();
    if (r.q.lead && !S.wiz._lead) { var l = D.leads.find(function (x) { return x.id === r.q.lead; }); if (l) { var p = l.def.split(' '); S.wiz.first = p[0]; S.wiz.last = p.slice(1).join(' '); S.wiz.jail = l.jail.id; S.wiz.lang = l.lang; S.wiz.cos[0].name = l.caller; S.wiz.cos[0].rel = l.rel; S.wiz.cos[0].phone = l.phone; var ci = D.charges.findIndex(function (c) { return c.d === l.charge; }); S.wiz.charges = [{ c: ci < 0 ? 0 : ci, amt: l.amount }]; S.wiz._lead = l.id; } }
    var w = S.wiz;
    var html = '<div class="head"><div><div class="eyebrow">New bond <i></i> Step ' + (w.step + 1) + ' of 5' + (w._lead ? ' <i></i> from lead ' + w._lead : '') + '</div><h1 class="title">Write a bond<span class="n">.</span></h1></div><div class="acts"><button class="btn ghost" data-act="wSample">' + ic('spark', 'sm') + 'Fill with sample data</button><a class="btn" href="#/bonds">Cancel</a></div></div>' +
      '<div class="wiz"><ol class="wsteps">' + STEPS.map(function (s, i) { return '<li class="' + (i < w.step ? 'done' : i === w.step ? 'cur' : '') + '"><i></i><span>' + s[0] + '<small>' + s[1] + '</small></span></li>'; }).join('') + '</ol>' +
      '<section class="card pad" id="wbody">' + stepBody() + '<div class="divider"></div><div class="split"><button class="btn" data-act="wPrev"' + (w.step ? '' : ' disabled') + '>' + ic('chevl', 'sm') + 'Back</button>' + (w.step < 4 ? '<button class="btn dark" data-act="wNext">Continue ' + ic('arrow', 'sm') + '</button>' : '<button class="btn pri" data-act="wCreate">' + ic('check', 'sm') + 'Create bond & send to sign</button>') + '</div></section>' +
      '<div id="wsum">' + summary() + '</div></div>';
    return { title: 'New bond', crumbs: [[D.agency.short, '#/'], ['Bonds', '#/bonds'], ['New bond']], html: html, mount: function (root) {
      var v = $('.wiz', root);
      v.addEventListener('input', function (e) {
        var t = e.target, k = t.getAttribute('data-w');
        if (k) w[k] = t.value;
        if (t.hasAttribute('data-wa')) w.charges[+t.getAttribute('data-wa')].amt = parseInt(t.value.replace(/\D/g, ''), 10) || 0;
        if (t.hasAttribute('data-cos')) w.cos[+t.getAttribute('data-cos')][t.getAttribute('data-k')] = t.value;
        if (t.id === 'wdown') { w.down = +t.value; $('#downV').textContent = money(down()); var i = inst(); $('#planTxt').innerHTML = i ? '<b>' + i.n + ' payments of ' + money(i.each) + '</b> ' + w.freq.toLowerCase() + '.' : '<b>Paid in full today.</b>'; }
        $('#wsum').innerHTML = summary();
      });
      v.addEventListener('change', function (e) {
        var t = e.target;
        if (t.hasAttribute('data-wc')) { var i = +t.getAttribute('data-wc'); w.charges[i].c = +t.value; var ch = D.charges[+t.value]; w.charges[i].amt = Math.round((ch.amt[0] + ch.amt[1]) / 2 / 500) * 500; TB.render(true); }
        if (t.id === 'wcol') { w.collateral = t.checked; TB.render(true); }
        if (t.hasAttribute('data-send')) w.send[t.getAttribute('data-send')] = t.checked;
      });
      v.addEventListener('click', function (e) { var b = e.target.closest('[data-wseg] button'); if (!b) return; var k = b.parentNode.getAttribute('data-wseg'); w[k] = k === 'rate' ? +b.getAttribute('data-v') : b.getAttribute('data-v'); if (k === 'rate') w.down = null; TB.render(true); });
    } };
  };
  A.wJail = function (el) { W().jail = el.getAttribute('data-v'); W().court = ''; TB.render(true); };
  A.wFreq = function (el) { W().freq = el.getAttribute('data-v'); TB.render(true); };
  A.wAddCharge = function () { W().charges.push({ c: 3, amt: 3000 }); TB.render(true); };
  A.wDelCharge = function (el) { if (W().charges.length > 1) W().charges.splice(+el.getAttribute('data-i'), 1); TB.render(true); };
  A.wAddCos = function () { W().cos.push({ name: '', rel: 'Father', phone: '', email: '', employer: '' }); TB.render(true); };
  A.wPrev = function () { W().step = Math.max(0, W().step - 1); TB.render(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  A.wNext = function () {
    var w = W();
    if (w.step === 0 && (!w.first.trim() || !w.last.trim())) { TB.toast('Add the defendant’s name', 'First and last name are required — or use “Fill with sample data”.'); var f = $(w.first.trim() ? '#w_last' : '#w_first'); f.focus(); f.classList.add('hl'); return; }
    if (w.step === 2 && !w.cos[0].name.trim()) { TB.toast('Add a cosigner', 'Someone needs to sign the indemnity agreement.'); $('#cn0').focus(); return; }
    w.step++; TB.render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  A.wSample = function () {
    var w = W(); w.first = 'Luis'; w.last = 'Hernandez'; w.dob = '1994-03-18'; w.phone = '(832) 555-0134'; w.addr = '6120 Bellaire Blvd, Houston, TX'; w.lang = 'ES'; w.booking = '03141592'; w.jail = 'j1';
    w.charges = [{ c: 1, amt: 3500 }, { c: 6, amt: 2000 }]; w.court = D.courts.Harris[1];
    w.cos = [{ name: 'Maria Hernandez', rel: 'Mother', phone: '(713) 555-0186', email: '', employer: 'Memorial Hermann' }];
    TB.render(true); TB.toast('Sample data filled', 'Click Continue to walk through each step.');
  };
  A.wCreate = function () {
    var w = W(), j = jailOf(), sur = amount() > 50000 ? D.sureties[0] : D.sureties[1];
    var num = 1200 + D.bonds.length, i = inst();
    var b = { id: 'IB-' + String(new Date().getFullYear()).slice(2) + '-' + num, num: num, def: { first: w.first, last: w.last, name: (w.first + ' ' + w.last).trim(), dob: w.dob ? new Date(w.dob + 'T00:00') : new Date(1994, 2, 18), phone: w.phone || '(832) 555-0134', addr: w.addr || '—', lang: w.lang, spn: w.booking || '—', employer: '—' },
      charges: w.charges.map(function (c) { var x = D.charges[c.c]; return { d: x.d, l: x.l }; }), amount: amount(), premium: premium(), collected: down(), balance: premium() - down(), plan: i ? { installments: i.n, amount: i.each, freq: w.freq, next: D.day(w.freq === 'Weekly' ? 7 : 14) } : null, pastDue: false,
      status: 'Pending', county: j.county, jail: j, court: w.court || D.courts[j.county][0], cause: '2' + (300000 + num), agent: D.agents[0], surety: sur, power: sur.prefix + '-' + (400000 + num), posted: new Date(),
      courtDates: [{ date: w.courtDate ? new Date(w.courtDate + 'T00:00') : D.day(18), time: '9:00 AM', court: w.court || D.courts[j.county][0], type: 'Arraignment', status: 'Scheduled' }],
      cosigners: w.cos.filter(function (c) { return c.name; }).map(function (c) { return { name: c.name, first: c.name.split(' ')[0], rel: c.rel, phone: c.phone || '(713) 555-0186', signed: false, employer: c.employer || '—' }; }),
      checkFreq: amount() >= 10000 ? 'Weekly' : 'Bi-weekly', lastCheck: null, collateral: w.collateral ? (w.colDesc || 'Collateral on file') : null, risk: 22, notes: [] };
    D.bonds.unshift(b);
    if (b.collected) D.payments.unshift({ id: 'PMT-' + (88700 + num), bond: b, amount: b.collected, at: new Date(), method: 'Card', by: b.cosigners[0].name, kind: 'Down payment' });
    D.templates.slice(0, 3).forEach(function (t) { if (w.send[t.id]) D.docs.unshift({ id: 'DOC-' + (32000 + num + t.id.length), tpl: t, bond: b, signer: t.who === 'Cosigner' ? b.cosigners[0].name : b.def.name, status: 'Sent', sent: new Date(), done: null }); });
    if (w._lead) { var l = D.leads.find(function (x) { return x.id === w._lead; }); if (l) l.stage = 'Posted'; }
    w.done = b.id; S.showDone = true; TB.render(true); S.showDone = false; window.scrollTo(0, 0);
    TB.pushFeed('v', '<b>' + esc(D.agents[0].first) + '</b> wrote bond ' + b.id + ' · ' + money(b.amount));
    setTimeout(function () { b.cosigners[0].signed = true; D.docs.filter(function (d) { return d.bond === b; }).forEach(function (d) { d.status = 'Completed'; d.done = new Date(); }); b.status = 'Active'; TB.toast('Signed in 2 minutes', b.cosigners[0].name + ' signed the paperwork from their phone.', { tone: 'g', href: '#/bonds/' + b.id, cta: 'Open bond' }); }, 9000);
  };
  function doneView() {
    var b = TB.bond(S.wiz.done);
    return { title: 'Bond created', crumbs: [['Bonds', '#/bonds'], ['Bond created']], html: '<section class="card success"><div class="big"><i></i></div><div class="eyebrow" style="justify-content:center">' + b.id + '</div><h1 class="title">Bond created<span class="n">.</span></h1><p class="muted" style="max-width:520px;margin:12px auto 0">Paperwork was texted to ' + esc(b.cosigners[0] ? b.cosigners[0].name : 'the cosigner') + '. Court reminders are scheduled, and the power and premium are on the books. You’ll get a notification the moment it’s signed.</p>' +
      '<div class="row" style="justify-content:center;margin-top:26px;flex-wrap:wrap"><a class="btn dark" href="#/bonds/' + b.id + '">Open bond ' + ic('arrow', 'sm') + '</a><a class="btn" href="#/new?fresh=1">Write another</a><a class="btn ghost" href="#/">Dashboard</a></div>' +
      '<div class="grid g3 mt2" style="max-width:760px;margin-inline:auto;text-align:start"><div class="card pad"><div class="eyebrow">Paperwork</div><p class="tight mt"><b>' + D.docs.filter(function (d) { return d.bond === b; }).length + ' documents</b> sent by text</p></div><div class="card pad"><div class="eyebrow">Reminders</div><p class="tight mt"><b>4 texts</b> scheduled before ' + TB.d(b.courtDates[0].date) + '</p></div><div class="card pad"><div class="eyebrow">Premium</div><p class="tight mt"><b>' + money(b.collected) + '</b> collected of ' + money(b.premium) + '</p></div></div></section>' };
  }
})();
