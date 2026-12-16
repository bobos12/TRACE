/* TRACE Bail demo — leads, court, check-ins, payments, e-sign, messages. */
(function () {
  'use strict';
  var TB = window.TB, D = TB.D, ic = TB.ic, esc = TB.esc, money = TB.money, $ = TB.$, $$ = TB.$$, A = TB.actions, S = TB.state;
  function sum(a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); }
  var SRC_IC = { 'AI assistant': 'spark', 'Website form': 'globe', 'Phone call': 'phone', 'Google call': 'phone', Referral: 'users' };

  /* ================= LEADS ================= */
  S.leadMine = S.leadMine || 'All';
  function leadCard(l) {
    return '<article class="lead' + (l.fresh ? ' new' : '') + '" draggable="true" data-lead="' + l.id + '" tabindex="0" aria-label="Lead ' + esc(l.def) + '"><div class="t"><div><b>' + esc(l.def) + '</b><small>' + esc(l.charge) + '</small></div>' + (l.lang === 'ES' ? '<span class="tag">ES</span>' : '') + '</div><small style="margin-top:8px">' + ic('jail', 'xs') + ' ' + esc(l.jail.name) + '</small><div class="f"><span class="tag" title="Source">' + ic(SRC_IC[l.source] || 'globe', 'xs') + '&nbsp;' + esc(l.source) + '</span><span class="amt">' + money(l.amount) + '</span></div><div class="f" style="margin-top:8px"><small class="time" style="margin:0" data-rel="' + l.at.getTime() + '">' + TB.rel(l.at) + '</small>' + (l.agent ? TB.av(l.agent.name, 'sm') : '<span class="chip hot plain" style="height:20px">Unassigned</span>') + '</div></article>';
  }
  function boardHtml() {
    var list = D.leads.filter(function (l) { return S.leadMine === 'All' || (l.agent && l.agent.id === 'a1'); });
    return D.stages.map(function (s) {
      var ls = list.filter(function (l) { return l.stage === s; });
      return '<section class="col" data-stage="' + s + '" aria-label="' + s + '"><h4><i' + (s === 'New' ? ' style="background:var(--vermilion)"' : s === 'Posted' ? ' style="background:var(--success)"' : '') + '></i>' + s + ' <span class="ct">' + ls.length + '</span><span class="sum">' + money(sum(ls, function (l) { return l.amount; }), true) + '</span></h4>' + ls.map(leadCard).join('') + (ls.length ? '' : '<div class="empty" style="padding:24px 8px;font-size:12.5px">Drop a lead here</div>') + '</section>';
    }).join('');
  }
  TB.views.leads = function (r) {
    var today = D.leads.filter(function (l) { return TB.sameDay(l.at, new Date()); }).length, ai = D.leads.filter(function (l) { return l.source === 'AI assistant'; }).length;
    var html = '<div class="head"><div><div class="eyebrow">Intake pipeline <i></i> drag cards between stages</div><h1 class="title">Leads</h1></div><div class="acts"><div class="seg" role="group" aria-label="Owner">' + ['All', 'Mine'].map(function (x) { return '<button data-act="leadMine" data-v="' + x + '" class="' + (S.leadMine === x ? 'on' : '') + '">' + (x === 'All' ? 'All leads' : 'Assigned to me') + '</button>'; }).join('') + '</div><button class="btn pri" data-act="addLead">' + ic('plus', 'sm') + 'Add lead</button></div></div>' +
      '<div class="grid g4" style="margin-bottom:18px">' + TB.kpi('New today', today, '', '', 'from every channel', true, [3, 5, 4, 6, 5, 7, 6, today]) + TB.kpi('Avg. first response', 2.2, '', ' min', '−38% since the AI assistant', true, [9, 8, 7, 6, 4, 3, 2.5, 2.2], 1) + TB.kpi('Lead → bond', 41, '', '%', '+6 pts vs last month', true, [31, 33, 35, 34, 37, 38, 40, 41]) + TB.kpi('From AI assistant', ai, '', '', 'answered after hours', null, [2, 3, 3, 4, 5, 5, 6, ai]) + '</div>' +
      '<div class="board" id="board">' + boardHtml() + '</div>';
    return { title: 'Leads', crumbs: [[D.agency.short, '#/'], ['Leads']], html: html, mount: function (v) {
      bindBoard(); TB.onLive = function (k) { if (k === 'lead' && TB.cur === 'leads') { $('#board').innerHTML = boardHtml(); bindBoard(); } };
      if (r.q.open) setTimeout(function () { openLead(r.q.open); }, 60);
    } };
  };
  function bindBoard() {
    var board = $('#board'); if (!board) return; var dragId = null;
    $$('.lead', board).forEach(function (c) {
      c.addEventListener('dragstart', function (e) { dragId = c.getAttribute('data-lead'); c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (x) { } });
      c.addEventListener('dragend', function () { c.classList.remove('dragging'); $$('.col', board).forEach(function (x) { x.classList.remove('over'); }); });
      c.addEventListener('click', function () { openLead(c.getAttribute('data-lead')); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLead(c.getAttribute('data-lead')); } });
    });
    $$('.col', board).forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('over'); moveLead(dragId, col.getAttribute('data-stage')); });
    });
  }
  function moveLead(id, stage) {
    var l = D.leads.find(function (x) { return x.id === id; }); if (!l || l.stage === stage) return;
    l.stage = stage; l.fresh = false; if (!l.agent) l.agent = D.agents[0];
    $('#board').innerHTML = boardHtml(); bindBoard(); TB.refreshNav();
    if (stage === 'Posted') TB.toast('Lead marked posted', 'Write the bond now to send paperwork to ' + l.caller + '.', { href: '#/new?lead=' + l.id, cta: 'Write the bond' });
    else TB.toast(l.def + ' → ' + stage, stage === 'Contacted' ? 'Call logged. Follow-up task set for 30 minutes.' : stage === 'Paperwork' ? 'Application link texted to ' + l.caller + '.' : 'Moved.');
  }
  function openLead(id) {
    var l = D.leads.find(function (x) { return x.id === id; }); if (!l) return;
    var transcript = l.source === 'AI assistant' ? '<h3 class="mt2">Assistant conversation</h3><div class="msgs" style="padding:12px;border-radius:var(--r);margin-top:10px;max-height:300px">' +
      [['in', l.lang === 'ES' ? 'Hola, arrestaron a mi hijo anoche. ¿Cómo lo saco?' : 'Hi, my ' + (l.rel === 'Mother' ? 'son' : 'family member') + ' got arrested last night. How do I get him out?'], ['auto', l.lang === 'ES' ? 'Lo siento mucho. Le ayudo ahora mismo. ¿En qué cárcel está y cuál es su nombre completo?' : 'I’m sorry you’re dealing with this — I can help right now. Which jail is he in, and what is his full name?'], ['in', l.def + ', ' + l.jail.name], ['auto', l.lang === 'ES' ? 'Gracias. La fianza parece ser de ' + money(l.amount) + '. Ofrecemos planes de pago. ¿A qué número le llama un agente?' : 'Thank you. The bond looks like ' + money(l.amount) + '. We offer payment plans. What number should a licensed agent call you on?'], ['in', l.phone], ['auto', l.lang === 'ES' ? 'Listo. Un agente le llamará en minutos.' : 'Done. A licensed agent will call you within minutes.']]
        .map(function (m) { return '<div class="msg ' + (m[0] === 'in' ? 'in' : 'auto') + '">' + esc(m[1]) + '</div>'; }).join('') + '</div>' : '';
    TB.drawer('Lead ' + l.id, '<div class="profile">' + TB.av(l.def, 'lg') + '<div><h2>' + esc(l.def) + '</h2><div class="meta"><span class="chip ' + (l.stage === 'New' ? 'hot' : l.stage === 'Posted' ? 'ok' : 'info') + '">' + l.stage + '</span><span class="tag">' + esc(l.source) + '</span>' + (l.lang === 'ES' ? '<span class="tag">Spanish</span>' : '') + '</div></div></div>' +
      '<dl class="kv mt2"><dt>Caller</dt><dd>' + esc(l.caller) + ' <span class="muted">(' + esc(l.rel) + ')</span></dd><dt>Phone</dt><dd class="mono">' + l.phone + '</dd><dt>Jail</dt><dd>' + esc(l.jail.full) + '</dd><dt>Charge</dt><dd>' + esc(l.charge) + '</dd><dt>Est. bond</dt><dd class="mono">' + money(l.amount) + ' · premium ' + money(Math.max(100, l.amount * 0.1)) + '</dd><dt>Received</dt><dd>' + TB.rel(l.at) + '</dd><dt>Note</dt><dd>' + esc(l.note) + '</dd></dl>' + transcript +
      '<div class="field mt2"><label for="lstage">Stage</label><select class="input" id="lstage">' + D.stages.map(function (s) { return '<option' + (s === l.stage ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>',
      '<button class="btn" data-act="call" data-n="' + esc(l.caller) + '">' + ic('phone', 'sm') + 'Call</button><a class="btn" href="#/messages">' + ic('msg', 'sm') + 'Text</a><a class="btn pri" href="#/new?lead=' + l.id + '">Write the bond</a>');
    $('#lstage').addEventListener('change', function (e) { TB.close(); moveLead(l.id, e.target.value); });
  }
  A.leadMine = function (el) { S.leadMine = el.getAttribute('data-v'); TB.render(true); };
  A.addLead = function () {
    TB.modal('Add lead', 'For walk-ins and calls to your cell. Website and assistant leads arrive on their own.', '<div class="fgrid"><div class="field"><label for="ld">Defendant</label><input class="input" id="ld" placeholder="Full name"></div><div class="field"><label for="lc">Caller</label><input class="input" id="lc" placeholder="Full name"></div><div class="field"><label for="lp">Phone</label><input class="input" id="lp" placeholder="(713) 555-0100"></div><div class="field"><label for="lj">Jail</label><select class="input" id="lj">' + D.jails.map(function (j) { return '<option value="' + j.id + '">' + j.name + '</option>'; }).join('') + '</select></div><div class="field full"><label for="lx">Charge</label><select class="input" id="lx">' + D.charges.map(function (c, i) { return '<option value="' + i + '">' + c.d + '</option>'; }).join('') + '</select></div></div>',
      '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doAddLead">Add lead</button>');
  };
  A.doAddLead = function () {
    var ch = D.charges[+$('#lx').value];
    D.leads.unshift({ id: 'L-' + (5400 + D.leads.length), def: $('#ld').value.trim() || 'Kevin Ortiz', caller: $('#lc').value.trim() || 'Diana Ortiz', rel: 'Sister', phone: $('#lp').value || '(713) 555-0122', jail: D.jails.find(function (j) { return j.id === $('#lj').value; }), charge: ch.d, amount: ch.amt[0], source: 'Phone call', stage: 'New', at: new Date(), lang: 'EN', agent: D.agents[0], note: 'Added by hand.', fresh: true });
    TB.close(); TB.render(true); TB.toast('Lead added', 'Assigned to you. The caller got a text confirmation.');
  };

  /* ================= COURT ================= */
  S.cal = S.cal || { y: D.today.getFullYear(), m: D.today.getMonth(), sel: new Date(D.today), mode: 'Month' };
  function eventsOn(d) { return TB.courtOn(d); }
  function dayPanel() {
    var d = S.cal.sel, ev = eventsOn(d);
    return '<section class="card"><div class="hd"><div><div class="eyebrow">' + TB.when(d) + '</div><h2>' + TB.dl(d) + '</h2></div><span class="pill-n">' + ev.length + '</span></div><div class="bd">' +
      (ev.length ? '<ul class="list">' + ev.map(function (x) { var past = TB.daysFrom(d) < 0; return '<li class="click" data-go="#/bonds/' + x.b.id + '" style="align-items:flex-start">' + TB.av(x.b.def.name, 'sm') + '<div class="grow"><b>' + esc(x.b.def.name) + '</b><small>' + x.c.time + ' · ' + esc(x.c.type) + '</small><small>' + esc(x.c.court) + '</small><div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">' + (x.c.status === 'Missed' ? '<span class="chip bad">Missed</span>' : past ? '<span class="chip ok">Appeared</span>' : '<span class="chip ok">Confirmed by text</span><span class="chip info plain">' + (TB.daysFrom(d) <= 1 ? '3 of 4 sent' : '2 of 4 sent') + '</span>') + '</div></div>' + (past ? '' : '<button class="iconbtn" data-act="remind" data-id="' + x.b.id + '" aria-label="Text reminder">' + ic('msg', 'sm') + '</button>') + '</li>'; }).join('') + '</ul>' : '<div class="empty">' + TB.cst(String(d.getDate())) + 'No hearings this day.</div>') + '</div></section>';
  }
  TB.views.court = function () {
    var c = S.cal, first = new Date(c.y, c.m, 1), start = new Date(first); start.setDate(1 - first.getDay());
    var mName = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    var total = 0, cells = '';
    for (var i = 0; i < 42; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i); var ev = eventsOn(d); if (d.getMonth() === c.m) total += ev.length;
      var cls = (d.getMonth() !== c.m ? ' out' : '') + (TB.sameDay(d, D.today) ? ' today' : '') + (TB.sameDay(d, c.sel) ? ' sel' : '');
      cells += '<button class="d' + cls + '" data-act="calDay" data-t="' + d.getTime() + '" aria-label="' + TB.dl(d) + ', ' + ev.length + ' hearings"><span class="n"><span>' + d.getDate() + '</span>' + (ev.length > 2 ? '<span class="muted">' + ev.length + '</span>' : '') + '</span>' +
        ev.slice(0, 2).map(function (x) { return '<span class="ev ' + (x.c.status === 'Missed' ? 'bad' : TB.daysFrom(d) < 0 ? 'ok' : '') + '">' + x.c.time.replace(':00', '').replace(' ', '').toLowerCase() + ' ' + esc(x.b.def.last) + '</span>'; }).join('') + (ev.length > 2 ? '<span class="more">+' + (ev.length - 2) + ' more</span>' : '') + '<span class="dots">' + ev.slice(0, 4).map(function () { return '<i></i>'; }).join('') + '</span></button>';
    }
    if (c.mode === 'List') {
      var rows = []; for (var k = 0; k < 30; k++) eventsOn(D.day(k)).forEach(function (x) { rows.push(x); });
    }
    var html = '<div class="head"><div><div class="eyebrow">' + total + ' hearings in ' + first.toLocaleDateString('en-US', { month: 'long' }) + ' <i></i> reminders automatic</div><h1 class="title">Court calendar</h1></div><div class="acts"><div class="seg">' + ['Month', 'List'].map(function (m) { return '<button data-act="calMode" data-v="' + m + '" class="' + (c.mode === m ? 'on' : '') + '">' + m + '</button>'; }).join('') + '</div><button class="btn" data-act="calSync">' + ic('cal', 'sm') + '<span class="lbl">Sync to Google</span></button></div></div>';
    if (c.mode === 'Month') html += '<div class="grid g-side"><section class="card" style="overflow:hidden"><div class="split" style="padding:14px 16px"><h2>' + mName + '</h2><div class="row" style="gap:6px"><button class="btn sm" data-act="calNav" data-d="-1" aria-label="Previous month">' + ic('chevl', 'sm') + '</button><button class="btn sm" data-act="calToday">Today</button><button class="btn sm" data-act="calNav" data-d="1" aria-label="Next month">' + ic('chevr', 'sm') + '</button></div></div><div class="cal">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(function (x) { return '<div class="dh">' + x + '</div>'; }).join('') + cells + '</div></section><div id="dayPanel">' + dayPanel() + '</div></div>';
    else html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Time</th><th>Defendant</th><th>Setting</th><th>Court</th><th>Agent</th><th>Reminders</th></tr></thead><tbody>' + rows.map(function (x) { return '<tr class="click" data-go="#/bonds/' + x.b.id + '"><td><b style="font-weight:500">' + TB.when(x.c.date) + '</b><br><small class="muted">' + TB.dw(x.c.date) + '</small></td><td class="mono">' + x.c.time + '</td><td><div class="who">' + TB.av(x.b.def.name, 'sm') + '<b>' + esc(x.b.def.name) + '</b></div></td><td>' + esc(x.c.type) + '</td><td class="muted">' + esc(x.c.court) + '</td><td>' + TB.av(x.b.agent.name, 'sm') + '</td><td><span class="chip ok">Confirmed</span></td></tr>'; }).join('') + '</tbody></table></div>';
    return { title: 'Court calendar', crumbs: [[D.agency.short, '#/'], ['Court calendar']], html: html };
  };
  A.calDay = function (el) { S.cal.sel = new Date(+el.getAttribute('data-t')); if (S.cal.sel.getMonth() !== S.cal.m) { S.cal.m = S.cal.sel.getMonth(); S.cal.y = S.cal.sel.getFullYear(); TB.render(true); return; } $$('.cal .d').forEach(function (d) { d.classList.toggle('sel', d === el); }); $('#dayPanel').innerHTML = dayPanel(); if (innerWidth < 1200) $('#dayPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  A.calNav = function (el) { var m = S.cal.m + +el.getAttribute('data-d'); var d = new Date(S.cal.y, m, 1); S.cal.m = d.getMonth(); S.cal.y = d.getFullYear(); TB.render(true); };
  A.calToday = function () { S.cal.m = D.today.getMonth(); S.cal.y = D.today.getFullYear(); S.cal.sel = new Date(D.today); TB.render(true); };
  A.calMode = function (el) { S.cal.mode = el.getAttribute('data-v'); TB.render(true); };
  A.calSync = function () { TB.toast('Calendar connected', 'Court dates now sync to each agent’s Google or Outlook calendar (demo).', { tone: 'g' }); };

  /* ================= CHECK-INS ================= */
  TB.views.checkins = function () {
    var missed = D.checkins.filter(function (c) { return c.status === 'Missed'; });
    var week = D.checkins.filter(function (c) { return c.status !== 'Missed' && TB.daysFrom(c.at) >= -7; });
    var dueToday = D.bonds.filter(function (b) { return b.status === 'Active' && b.lastCheck && TB.daysFrom(b.lastCheck) === -(b.checkFreq === 'Weekly' ? 7 : 14); }).length + 4;
    var comp = Math.round(100 * (D.checkins.length - missed.length) / D.checkins.length * 10) / 10;
    var pins = missed.concat(D.checkins.filter(function (c) { return c.status !== 'Missed'; }).slice(0, 26)).map(function (c) { return '<button class="pin' + (c.status === 'Missed' ? ' bad' : '') + '" style="left:' + c.x + '%;top:' + c.y + '%" data-go="#/bonds/' + c.bond.id + '" aria-label="' + esc(c.bond.def.name) + '"><i></i><span class="pl">' + esc(c.bond.def.name) + ' · ' + (c.status === 'Missed' ? 'missed' : TB.rel(c.at)) + '</span></button>'; }).join('') +
      D.jails.map(function (j) { return '<button class="pin jail" style="left:' + j.x + '%;top:' + j.y + '%" aria-label="' + esc(j.name) + '"><i></i><span class="pl">' + esc(j.name) + '</span></button>'; }).join('');
    var html = '<div class="head"><div><div class="eyebrow">Selfie + GPS check-ins <i></i> by text link, no app to install</div><h1 class="title">Check-ins</h1></div><div class="acts"><button class="btn" data-act="checkRules">' + ic('sliders', 'sm') + '<span class="lbl">Rules</span></button><button class="btn pri" data-act="checkAll">' + ic('send', 'sm') + 'Request from everyone due</button></div></div>' +
      (missed.length ? '<div class="banner danger">' + ic('alert') + '<p><b>' + missed.length + ' missed check-ins.</b> Each got 3 automatic texts. Their cosigners were notified, and the agents have a call task.</p></div>' : '') +
      '<div class="grid g4">' + TB.kpi('Due today', dueToday, '', '', 'links go out at 9:00 AM', null, [5, 7, 6, 8, 6, 7, 5, dueToday]) + TB.kpi('Checked in · 7 days', week.length, '', '', 'on time', true, [20, 22, 21, 25, 24, 26, 27, week.length]) + TB.kpi('Missed', missed.length, '', '', 'needs a call today', false, [6, 5, 5, 4, 4, 3, 4, missed.length]) + TB.kpi('Compliance', comp, '', '%', 'last 30 days', true, [88, 89, 90, 91, 91, 92, 93, comp], 1) + '</div>' +
      '<div class="grid g-main mt"><section class="card"><div class="hd"><div><div class="eyebrow">Last known locations</div><h2>Where everyone checked in</h2></div><div class="legend"><span><i style="background:var(--success);transform:rotate(45deg);width:8px;height:8px"></i>On time</span><span><i style="background:var(--danger);transform:rotate(45deg);width:8px;height:8px"></i>Missed</span><span><i style="background:var(--ink);transform:rotate(45deg);width:8px;height:8px"></i>Jail</span></div></div><div class="bd"><div class="map"><svg viewBox="0 0 160 100" aria-hidden="true"><path class="water" d="M112 100 C 118 80, 131 70, 160 64 L160 100Z"/><path class="road" d="M0 53 C 48 50, 96 54, 160 48"/><path class="road" d="M80 0 C 83 32, 80 64, 74 100"/><path class="road2" d="M16 0 C 48 32, 96 64, 144 100"/><path class="road2" d="M0 80 C 48 74, 64 32, 128 0"/><ellipse class="road2" cx="82" cy="53" rx="35" ry="22"/><path class="cty" d="M0 32 H160"/><path class="cty" d="M61 32 V100"/></svg><span class="lbl" style="left:2%;top:4%">Montgomery</span><span class="lbl" style="left:56%;top:36%">Harris</span><span class="lbl" style="left:2%;bottom:4%">Fort Bend</span>' + pins + '</div></div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow"><span class="live-dot"></span> Live</div><h2>Latest check-ins</h2></div></div><div class="bd"><ul class="list">' + D.checkins.slice(0, 7).map(function (c) { return '<li class="click" data-go="#/bonds/' + c.bond.id + '">' + TB.av(c.bond.def.name, 'sm') + '<div class="grow"><b>' + esc(c.bond.def.name) + '</b><small>' + (c.status === 'Missed' ? 'Due ' + TB.d(c.due) + ' · 3 reminders sent' : c.method) + '</small></div>' + (c.status === 'Missed' ? '<span class="chip bad">Missed</span>' : '<span class="time">' + TB.rel(c.at) + '</span>') + '</li>'; }).join('') + '</ul></div></section></div>' +
      '<h2 class="mt2" style="margin-bottom:12px">Everyone on check-ins</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Defendant</th><th>Schedule</th><th>Last check-in</th><th>Method</th><th>Next due</th><th>Status</th><th></th></tr></thead><tbody>' +
      D.bonds.filter(function (b) { return b.status === 'Active' && b.lastCheck; }).sort(function (a, b) { return a.lastCheck - b.lastCheck; }).slice(0, 14).map(function (b) { var m = TB.daysFrom(b.lastCheck) < -8; var nd = new Date(b.lastCheck.getTime() + (b.checkFreq === 'Weekly' ? 7 : 14) * 86400000); return '<tr class="click' + (m ? ' flag' : '') + '" data-go="#/bonds/' + b.id + '"><td><div class="who">' + TB.av(b.def.name, 'sm') + '<div><b>' + esc(b.def.name) + '</b><small>' + b.id + '</small></div></div></td><td>' + b.checkFreq + '</td><td>' + TB.when(b.lastCheck) + '<br><small class="muted">' + TB.t(b.lastCheck) + '</small></td><td class="muted">Selfie + GPS</td><td>' + (m ? '<b style="color:var(--danger);font-weight:500">Overdue</b>' : TB.d(nd)) + '</td><td>' + TB.statusChip(m ? 'Missed' : 'On time') + '</td><td><button class="btn xs" data-act="reqCheckin" data-id="' + b.id + '">Request now</button></td></tr>'; }).join('') + '</tbody></table></div>';
    return { title: 'Check-ins', crumbs: [[D.agency.short, '#/'], ['Check-ins']], html: html };
  };
  A.checkAll = function () { TB.toast('Check-in links sent', 'Everyone due today got a text with their check-in link.', { tone: 'g' }); };
  A.checkRules = function () {
    TB.modal('Check-in rules', 'Applied automatically when a bond is written.', '<ul class="list">' + [['Misdemeanor bonds', 'Bi-weekly'], ['Felony bonds under $25K', 'Weekly'], ['Felony bonds $25K and over', 'Twice a week'], ['High risk score (60+)', 'Daily for 14 days']].map(function (r) { return '<li><div class="grow"><b>' + r[0] + '</b></div><select class="input sm" style="width:auto" aria-label="' + r[0] + '"><option>' + r[1] + '</option><option>Daily</option><option>Weekly</option><option>Bi-weekly</option><option>Monthly</option></select></li>'; }).join('') + '</ul><div class="divider"></div><label class="check"><input type="checkbox" checked> Require a selfie</label><label class="check mt"><input type="checkbox" checked> Record GPS location</label><label class="check mt"><input type="checkbox" checked> Alert the cosigner after 24 h</label>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="saved">Save rules</button>');
  };
  A.saved = function () { TB.close(); TB.toast('Saved', 'Demo only — nothing is stored.'); };

  /* ================= PAYMENTS ================= */
  TB.views.payments = function (r) {
    var tab = r.q.tab || 'tx', start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
    var mtd = D.payments.filter(function (p) { return p.at >= start; });
    var act = D.bonds.filter(function (b) { return b.status === 'Active' || b.status === 'Forfeiture'; });
    var outst = sum(act, function (b) { return b.balance; }), pd = act.filter(function (b) { return b.pastDue; }), plans = act.filter(function (b) { return b.plan && b.balance > 0; });
    var methods = {}; D.payments.forEach(function (p) { methods[p.method] = (methods[p.method] || 0) + p.amount; });
    var mrows = Object.keys(methods).map(function (k) { return { k: k, v: methods[k] }; }).sort(function (a, b) { return b.v - a.v; });
    var lbls = TB.monthLabels();
    var html = '<div class="head"><div><div class="eyebrow">Premiums, plans and receipts <i></i> card · Zelle · cash · ACH</div><h1 class="title">Payments</h1></div><div class="acts"><button class="btn" data-act="payLinkAny">' + ic('link', 'sm') + '<span class="lbl">Send pay link</span></button><button class="btn pri" data-act="pay">' + ic('plus', 'sm') + 'Record payment</button></div></div>' +
      (pd.length ? '<div class="banner">' + ic('alert') + '<p><b>' + pd.length + ' payment plans are past due</b> (' + money(sum(pd, function (b) { return b.balance; })) + '). Reminders go out tomorrow at 9:00 AM.</p><a class="btn sm" href="#/payments?tab=pastdue">Review</a></div>' : '') +
      '<div class="grid g4">' + TB.kpi('Collected this month', sum(mtd, function (p) { return p.amount; }), '$', '', mtd.length + ' payments', true, D.premiumSeries.slice(-8)) + TB.kpi('Outstanding premium', outst, '$', '', 'on ' + plans.length + ' active plans', null, [30, 32, 31, 33, 34, 33, 35, 34]) + TB.kpi('Past due', sum(pd, function (b) { return b.balance; }), '$', '', pd.length + ' plans', false, [8, 7, 7, 6, 7, 6, 5, pd.length]) + TB.kpi('Paid on time', 91.6, '', '%', '+3.1 pts since auto-reminders', true, [84, 85, 86, 88, 88, 90, 91, 91.6], 1) + '</div>' +
      '<div class="grid g-main mt"><section class="card"><div class="hd"><div><div class="eyebrow">Last 12 months</div><h2>Premium collected</h2></div></div><div class="bd">' + TB.line(D.premiumSeries, lbls, { label: 'Premium collected per month', pre: '$', fmtAx: function (v) { return Math.round(v / 1000) + 'K'; }, every: 2 }) + '</div></section>' +
      '<section class="card"><div class="hd"><div><div class="eyebrow">All time · sample</div><h2>How families pay</h2></div></div><div class="bd">' + TB.hbars(mrows, { fmt: function (v) { return money(v, true); }, hiFirst: true }) + '<p class="muted" style="font-size:12.5px;margin:16px 0 0">Zelle payments are matched to the bond automatically by name and amount.</p></div></section></div>' +
      '<div class="tabs mt2" role="tablist">' + [['tx', 'Transactions', D.payments.length], ['plans', 'Payment plans', plans.length], ['pastdue', 'Past due', pd.length]].map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '" data-go="#/payments?tab=' + t[0] + '">' + t[1] + ' <span class="ct">' + t[2] + '</span></button>'; }).join('') + '</div>';
    if (tab === 'tx') html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Payment</th><th>Date</th><th>Bond</th><th>Paid by</th><th>Method</th><th>Type</th><th class="r">Amount</th></tr></thead><tbody>' + D.payments.slice(0, 25).map(function (p) { return '<tr class="click" data-go="#/bonds/' + p.bond.id + '?tab=payments"><td class="mono">' + p.id + '</td><td>' + TB.d(p.at) + ' <small class="muted">' + TB.t(p.at) + '</small></td><td><div class="who">' + TB.av(p.bond.def.name, 'sm') + '<div><b>' + esc(p.bond.def.name) + '</b><small>' + p.bond.id + '</small></div></div></td><td>' + esc(p.by) + '</td><td><span class="tag">' + p.method + '</span></td><td class="muted">' + p.kind + '</td><td class="r mono">' + money(p.amount) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (tab === 'plans') html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bond</th><th>Plan</th><th>Progress</th><th>Next payment</th><th>Card on file</th><th>Status</th><th class="r">Balance</th></tr></thead><tbody>' + plans.map(function (b) { return '<tr class="click" data-go="#/bonds/' + b.id + '?tab=payments"><td><div class="who">' + TB.av(b.def.name, 'sm') + '<div><b>' + esc(b.def.name) + '</b><small>' + b.id + '</small></div></div></td><td>' + money(b.plan.amount) + ' ' + b.plan.freq.toLowerCase() + '</td><td style="min-width:140px"><div class="meter"><i class="' + (b.pastDue ? 'bad' : 'ok') + '" style="width:' + Math.round(100 * b.collected / b.premium) + '%"></i></div><small class="muted">' + money(b.collected) + ' of ' + money(b.premium) + '</small></td><td>' + TB.d(b.plan.next) + '</td><td class="mono muted">···· ' + (1000 + b.num * 7 % 9000) + '</td><td>' + TB.statusChip(b.pastDue ? 'Past due' : 'Current') + '</td><td class="r mono">' + money(b.balance) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (tab === 'pastdue') html += '<div class="grid g3">' + pd.map(function (b) { var days = Math.abs(TB.daysFrom(b.plan.next)); return '<section class="card pad"><div class="split"><div class="who" style="display:flex;gap:10px;align-items:center">' + TB.av(b.def.name) + '<div><b>' + esc(b.def.name) + '</b><br><small class="muted">' + esc(b.cosigners[0].name) + ' · ' + esc(b.cosigners[0].rel) + '</small></div></div><span class="chip bad">' + days + ' days</span></div><div class="split mt"><span class="muted">Missed installment</span><b class="mono">' + money(b.plan.amount) + '</b></div><div class="split"><span class="muted">Remaining balance</span><b class="mono">' + money(b.balance) + '</b></div><div class="row mt"><button class="btn sm" data-act="payLink" data-id="' + b.id + '">' + ic('link', 'xs') + 'Text pay link</button><button class="btn sm" data-act="call" data-n="' + esc(b.cosigners[0].name) + '">' + ic('phone', 'xs') + 'Call</button><button class="btn sm dark" data-act="pay" data-id="' + b.id + '">Record</button></div></section>'; }).join('') + '</div>';
    return { title: 'Payments', crumbs: [[D.agency.short, '#/'], ['Payments']], html: html, mount: function () { if (r.q.record) { setTimeout(function () { TB.recordPayment(); }, 50); history.replaceState(null, '', '#/payments'); } } };
  };
  A.payLinkAny = function () { TB.modal('Send a pay link', 'They pay by card or Zelle from their phone. No app, no login.', '<div class="field"><label for="plb">Bond</label><select class="input" id="plb">' + D.bonds.filter(function (b) { return b.balance > 0; }).map(function (b) { return '<option>' + b.id + ' · ' + esc(b.cosigners[0].name) + ' · ' + money(b.balance) + '</option>'; }).join('') + '</select></div><div class="paper mt" style="font-family:var(--sans);max-width:300px;margin-inline:auto"><b>' + esc(D.agency.name) + '</b><p class="muted" style="margin:6px 0 12px">Pay your bond premium securely.</p><div class="split"><span>Amount due</span><b class="mono">$150</b></div><div style="margin-top:12px;background:#14130F;color:#fff;text-align:center;padding:10px;border-radius:4px;font-weight:600">Pay $150</div><p style="text-align:center;font-size:11px;color:#6E695D;margin:8px 0 0">Card · Apple Pay · Zelle</p></div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="sentLink">' + ic('send', 'sm') + 'Text link</button>'); };
  A.sentLink = function () { TB.close(); TB.toast('Pay link texted', 'You’ll be notified as soon as it’s paid.', { tone: 'g' }); };

  /* ================= DOCUMENTS ================= */
  function paperHtml(tpl, b, signer, status, signed) {
    b = b || D.bonds[0]; var cos = b.cosigners[0];
    return '<div class="paper"><h4>' + tpl.name + '</h4><div class="sub">' + esc(D.agency.name) + ' · ' + esc(D.agency.license) + ' · Bond ' + b.id + '</div>' +
      '<p>This agreement is made on <span class="blank">' + TB.dy(b.posted) + '</span> between <span class="blank">' + esc(D.agency.name) + '</span> (“Agent”) and <span class="blank">' + esc(signer || cos.name) + '</span> (“Indemnitor”) for the release of <span class="blank">' + esc(b.def.name) + '</span> on a bail bond of <span class="blank">' + money(b.amount) + '</span> in <span class="blank">' + esc(b.court) + '</span>.</p>' +
      '<p>1. The Indemnitor agrees to pay a premium of <span class="blank">' + money(b.premium) + '</span>, which is fully earned when the bond is posted' + (b.plan ? ', on the payment plan attached' : '') + '.</p><p>2. The Indemnitor will make sure the defendant appears at every court date and check-in, and will notify the Agent of any change of address or phone.</p><p>3. If the defendant fails to appear, the Indemnitor is responsible for the full bond amount and reasonable recovery costs, as allowed by Texas law.</p><p class="muted" style="color:#6E695D">Sample document for demonstration. Not legal advice.</p>' +
      '<div class="sigs"><div class="sig">' + (status === 'Completed' || signed ? '<span class="s">' + esc(signed || signer || cos.name) + '</span>' : '<span class="need">Sign here</span>') + 'Indemnitor</div><div class="sig"><span class="s">' + esc(b.agent.name) + '</span>Agent · ' + esc(b.agent.lic) + '</div></div></div>';
  }
  TB.paperHtml = paperHtml;
  function auditHtml(d) {
    var s = d.sent || new Date(); var t = function (m) { return TB.t(new Date(s.getTime() + m * 60000)); };
    var rows = [['', 'Sent by text to ' + esc(d.signer), t(0)]];
    if (d.status !== 'Sent' && d.status !== 'Draft') rows.push(['', 'Opened on iPhone · Houston, TX', t(3)]);
    if (d.status === 'Completed') { rows.push(['', 'ID photo and selfie verified', t(5)]); rows.push(['g', 'Signed · IP 203.0.113.' + (d.signer.length * 7 % 250), t(6)]); rows.push(['g', 'Copy texted to all parties', t(6)]); }
    if (d.status === 'Declined') rows.push(['r', 'Declined — “Need to talk to my husband first”', t(9)]);
    return '<ul class="timeline">' + rows.map(function (r) { return '<li class="' + r[0] + '"><span class="time">' + r[2] + '</span><div>' + r[1] + '</div></li>'; }).join('') + '</ul>';
  }
  A.previewDoc = function (el) {
    var tpl = D.templates.find(function (t) { return t.id === el.getAttribute('data-tpl'); }) || D.templates[0];
    var b = el.getAttribute('data-id') ? TB.bond(el.getAttribute('data-id')) : D.bonds[0];
    var docId = el.getAttribute('data-doc'); var d = docId ? D.docs.find(function (x) { return x.id === docId; }) : { tpl: tpl, bond: b, signer: el.getAttribute('data-signer') || b.cosigners[0].name, status: el.getAttribute('data-status') || 'Draft', sent: b.posted };
    TB.drawer(tpl.name, '<div class="split" style="margin-bottom:14px">' + TB.statusChip(d.status) + '<span class="muted mono" style="font-size:12px">' + (d.id || 'Template') + '</span></div>' + paperHtml(d.tpl, d.bond, d.signer, d.status) + '<h3 class="mt2">Audit trail</h3><div class="mt">' + auditHtml(d) + '</div>',
      (d.status === 'Sent' || d.status === 'Viewed' ? '<button class="btn" data-act="nudge">' + ic('bell', 'sm') + 'Remind signer</button><button class="btn pri" data-act="trySign" data-doc="' + (d.id || '') + '">' + ic('pen', 'sm') + 'Try signing as ' + esc(d.signer.split(' ')[0]) + '</button>' : '<button class="btn" data-act="dl">' + ic('download', 'sm') + 'Download PDF</button><button class="btn dark" data-act="close">Done</button>'));
  };
  A.nudge = function () { TB.toast('Reminder sent', 'The signer got a new link by text.'); };
  A.dl = function () { TB.toast('PDF ready', 'Signed copy with the audit certificate (demo).'); };
  TB.views.documents = function (r) {
    var tab = r.q.tab || 'all';
    var awaiting = D.docs.filter(function (d) { return d.status === 'Sent' || d.status === 'Viewed'; });
    var list = tab === 'awaiting' ? awaiting : tab === 'completed' ? D.docs.filter(function (d) { return d.status === 'Completed'; }) : D.docs;
    var html = '<div class="head"><div><div class="eyebrow">Powered by TRACE Sign <i></i> signed from any phone</div><h1 class="title">E-sign documents</h1></div><div class="acts"><button class="btn" data-act="trySign">' + ic('pen', 'sm') + '<span class="lbl">Try signing</span></button><button class="btn pri" data-act="sendDoc">' + ic('send', 'sm') + 'Send document</button></div></div>' +
      '<div class="grid g4">' + TB.kpi('Awaiting signature', awaiting.length, '', '', 'auto-reminded every 4 h', null, [5, 6, 4, 5, 3, 4, 5, awaiting.length]) + TB.kpi('Signed this month', 46, '', '', '+12 vs last month', true, [22, 25, 28, 30, 34, 37, 40, 46]) + TB.kpi('Median time to sign', 14, '', ' min', 'from text to signature', true, [62, 48, 35, 28, 22, 19, 16, 14]) + TB.kpi('Templates', D.templates.length, '', '', 'fields pre-filled from the bond', null, [3, 4, 4, 5, 5, 6, 6, 6]) + '</div>' +
      '<div class="tabs mt2" role="tablist">' + [['all', 'All', D.docs.length], ['awaiting', 'Awaiting', awaiting.length], ['completed', 'Completed', D.docs.filter(function (d) { return d.status === 'Completed'; }).length], ['templates', 'Templates', D.templates.length]].map(function (t) { return '<button role="tab" aria-selected="' + (tab === t[0]) + '" class="' + (tab === t[0] ? 'on' : '') + '" data-go="#/documents?tab=' + t[0] + '">' + t[1] + ' <span class="ct">' + t[2] + '</span></button>'; }).join('') + '</div>';
    if (tab === 'templates') html += '<div class="grid g3">' + D.templates.map(function (t) { return '<section class="card pad"><div class="split"><span class="av" style="border-radius:var(--r)">' + ic('doc', 'sm') + '</span><span class="tag">' + t.pages + ' pages</span></div><h3 class="mt">' + t.name + '</h3><p class="muted" style="font-size:13px">Signed by the ' + t.who.toLowerCase() + ' · English & Spanish</p><div class="row"><button class="btn sm" data-act="previewDoc" data-tpl="' + t.id + '">' + ic('eye', 'xs') + 'Preview</button><button class="btn sm" data-act="sendDoc" data-tpl="' + t.id + '">' + ic('send', 'xs') + 'Send</button></div></section>'; }).join('') + '<button class="card pad" style="border-style:dashed;display:grid;place-items:center;min-height:170px;color:var(--muted);background:none" data-act="newTpl">' + ic('plus', 'lg') + '<span>Upload your own form</span></button></div>';
    else html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Document</th><th>Bond</th><th>Signer</th><th>Sent</th><th>Progress</th><th>Status</th></tr></thead><tbody>' + list.map(function (d) { var st = { Draft: 0, Sent: 1, Viewed: 2, Completed: 3, Declined: 2 }[d.status]; return '<tr class="click" data-act="previewDoc" data-doc="' + d.id + '" data-tpl="' + d.tpl.id + '"><td><div class="who"><span class="av sm" style="border-radius:var(--r)">' + ic('doc', 'xs') + '</span><div><b>' + d.tpl.name + '</b><small class="mono">' + d.id + '</small></div></div></td><td class="mono">' + d.bond.id + '</td><td>' + esc(d.signer) + '</td><td>' + TB.rel(d.sent) + '</td><td style="min-width:160px"><div class="steps" style="margin:0">' + ['Sent', 'Opened', 'Signed'].map(function (s, i) { return '<div class="st ' + (i < st ? 'done' : '') + '" style="font-size:11px"><i style="width:9px;height:9px;margin-bottom:4px"></i>' + s + '</div>'; }).join('') + '</div></td><td>' + TB.statusChip(d.status) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return { title: 'E-sign documents', crumbs: [[D.agency.short, '#/'], ['E-sign documents']], html: html, mount: function () {
      if (r.q.send) { setTimeout(function () { A.sendDoc(); }, 50); history.replaceState(null, '', '#/documents'); }
      if (r.q.open) { var d = D.docs.find(function (x) { return x.id === r.q.open; }); if (d) setTimeout(function () { var f = document.createElement('i'); f.setAttribute('data-doc', d.id); f.setAttribute('data-tpl', d.tpl.id); A.previewDoc(f); }, 50); }
    } };
  };
  A.newTpl = function () { TB.toast('Upload a PDF', 'Drag signature, date and initial fields onto any page — we set up your forms during onboarding.'); };
  A.sendDoc = function (el) {
    var b = el && el.getAttribute && el.getAttribute('data-id') ? TB.bond(el.getAttribute('data-id')) : D.bonds.find(function (x) { return x.status === 'Active'; });
    var tp = el && el.getAttribute && el.getAttribute('data-tpl') || 'tp1';
    TB.modal('Send for signature', 'Fields fill in from the bond. The signer gets a text and signs in about two minutes.', '<div class="fgrid"><div class="field full"><label for="sdt">Document</label><select class="input" id="sdt">' + D.templates.map(function (t) { return '<option value="' + t.id + '"' + (t.id === tp ? ' selected' : '') + '>' + t.name + ' · ' + t.pages + ' pages</option>'; }).join('') + '</select></div><div class="field full"><label for="sdb">Bond</label><select class="input" id="sdb">' + D.bonds.filter(function (x) { return x.status !== 'Exonerated'; }).slice(0, 30).map(function (x) { return '<option value="' + x.id + '"' + (x === b ? ' selected' : '') + '>' + x.id + ' · ' + esc(x.def.name) + '</option>'; }).join('') + '</select></div><div class="field"><label for="sds">Signer</label><select class="input" id="sds">' + b.cosigners.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('') + '<option>' + esc(b.def.name) + '</option></select></div><div class="field"><span class="lbl-s">Language</span><div class="seg"><button class="on" data-act="segPick">English</button><button data-act="segPick">Español</button></div></div><label class="check full"><input type="checkbox" checked> Ask for a photo ID and selfie</label><label class="check full"><input type="checkbox" checked> Remind every 4 hours until signed</label></div>',
      '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doSendDoc">' + ic('send', 'sm') + 'Send by text</button>');
  };
  A.segPick = function (el) { $$('button', el.parentNode).forEach(function (x) { x.classList.toggle('on', x === el); }); };
  A.doSendDoc = function () {
    var t = D.templates.find(function (x) { return x.id === $('#sdt').value; }), b = TB.bond($('#sdb').value), s = $('#sds').value;
    var d = { id: 'DOC-' + (32100 + D.docs.length), tpl: t, bond: b, signer: s, status: 'Sent', sent: new Date(), done: null }; D.docs.unshift(d);
    TB.close(); if (TB.cur === 'documents') TB.render(true); else if (TB.parse().id) TB.render(true);
    TB.toast('Sent to ' + s, t.name + ' is on its way by text.', { tone: 'g' });
    setTimeout(function () { d.status = 'Viewed'; TB.toast('Opened', s + ' opened the ' + t.name.toLowerCase() + '.'); if (TB.cur === 'documents') TB.render(true); }, 6000);
    setTimeout(function () { d.status = 'Completed'; d.done = new Date(); TB.toast('Signed', s + ' signed the ' + t.name.toLowerCase() + '.', { tone: 'g', href: '#/documents?open=' + d.id, cta: 'View signed copy' }); TB.pushFeed('k', '<b>' + esc(s) + '</b> signed the ' + esc(t.name.toLowerCase())); if (TB.cur === 'documents') TB.render(true); }, 13000);
  };
  A.trySign = function (el) {
    var d = el && el.getAttribute('data-doc') ? D.docs.find(function (x) { return x.id === el.getAttribute('data-doc'); }) : null;
    if (!d) d = D.docs.find(function (x) { return x.status === 'Sent' || x.status === 'Viewed'; }) || { tpl: D.templates[0], bond: D.bonds[0], signer: D.bonds[0].cosigners[0].name };
    TB.modal('What the cosigner sees', 'This is the signing page that opens from the text message.', '<div style="max-width:420px;margin:0 auto">' + paperHtml(d.tpl, d.bond, d.signer, 'Sent') + '<p class="lbl-s mt2">Sign with your finger or mouse</p><div class="sigpad"><canvas id="sigc" width="800" height="320" aria-label="Signature pad"></canvas><div class="ln"></div><div class="ph" id="sigph">Sign here</div></div><div class="split mt"><label class="check" style="font-size:13px"><input type="checkbox" id="sigok" checked> I agree to sign electronically</label><button class="btn ghost sm" id="sigclr">Clear</button></div></div>',
      '<button class="btn" data-act="close">Cancel</button><button class="btn pri" id="sigdone" disabled>Finish signing</button>', 'wide');
    var c = $('#sigc'), ctx = c.getContext('2d'), drawing = false, has = false, last = null;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#14130F';
    function pos(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; }
    c.addEventListener('pointerdown', function (e) { drawing = true; last = pos(e); c.setPointerCapture(e.pointerId); $('#sigph').style.display = 'none'; });
    c.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.quadraticCurveTo(last[0], last[1], p[0], p[1]); ctx.stroke(); last = p; if (!has) { has = true; $('#sigdone').disabled = false; } });
    c.addEventListener('pointerup', function () { drawing = false; });
    $('#sigclr').onclick = function () { ctx.clearRect(0, 0, c.width, c.height); has = false; $('#sigdone').disabled = true; $('#sigph').style.display = ''; };
    $('#sigdone').onclick = function () {
      if (d.id) { d.status = 'Completed'; d.done = new Date(); }
      TB.close(); TB.toast('Signed and stored', 'Signed copy texted to everyone, with a full audit trail.', { tone: 'g' }); TB.pushFeed('k', '<b>' + esc(d.signer) + '</b> signed the ' + esc(d.tpl.name.toLowerCase()));
      if (TB.cur === 'documents') TB.render(true);
    };
  };

  /* ================= MESSAGES ================= */
  S.thread = S.thread || 't1'; S.msgLang = S.msgLang || null;
  function threadList(q) {
    q = (q || '').toLowerCase();
    return D.threads.filter(function (t) { return !q || (t.who + ' ' + t.bond.def.name).toLowerCase().indexOf(q) > -1; }).map(function (t) { var m = t.msgs[t.msgs.length - 1]; return '<button class="thread' + (t.id === S.thread ? ' on' : '') + (t.unread ? ' unread' : '') + '" data-act="openThread" data-t="' + t.id + '">' + TB.av(t.who, 'sm') + '<div class="grow"><b>' + esc(t.who) + '<span>' + TB.rel(m.at) + '</span></b><small>' + (m.dir === 'out' ? 'You: ' : '') + esc(m.text) + '</small></div>' + (t.unread ? '<span class="pill-n" style="background:var(--nuqta);color:var(--on-nuqta)">' + t.unread + '</span>' : '') + '</button>'; }).join('');
  }
  function msgsHtml(t) {
    var out = '', lastDay = '';
    t.msgs.forEach(function (m) { var dy = TB.when(m.at); if (dy !== lastDay) { out += '<div class="day">' + (dy === 'Today' || dy === 'Yesterday' ? dy : TB.dw(m.at)) + '</div>'; lastDay = dy; } out += '<div class="msg ' + (m.dir === 'in' ? 'in' : m.auto ? 'out auto' : 'out') + '">' + esc(m.text) + '<span class="mt">' + (m.auto ? 'Automated · ' : '') + TB.t(m.at) + (m.dir === 'out' ? ' · Delivered' : '') + '</span></div>'; });
    return out;
  }
  TB.views.messages = function (r) {
    if (r.q.t) S.thread = r.q.t;
    var t = D.threads.find(function (x) { return x.id === S.thread; }) || D.threads[0]; t.unread = 0;
    var b = t.bond, n = TB.nextCourt(b), lang = S.msgLang || t.lang;
    var html = '<div class="head"><div><div class="eyebrow">Two-way texting <i></i> from your agency number <i></i> English & Spanish</div><h1 class="title">Messages</h1></div><div class="acts"><a class="btn" href="#/automations">' + ic('zap', 'sm') + '<span class="lbl">Automated texts</span></a><button class="btn pri" data-act="newMsg">' + ic('plus', 'sm') + 'New message</button></div></div>' +
      '<div class="inbox" id="inbox"><div class="threads"><div class="sh"><div class="inwrap">' + ic('search', 'sm') + '<input class="input sm" id="tq" placeholder="Search conversations" aria-label="Search conversations"></div></div><div id="tlist">' + threadList() + '</div></div>' +
      '<div class="convo"><div class="ch"><button class="iconbtn" data-act="backThreads" aria-label="All conversations" style="' + (innerWidth > 760 ? 'display:none' : '') + '">' + ic('chevl') + '</button>' + TB.av(t.who) + '<div class="grow" style="min-width:0"><b>' + esc(t.who) + '</b><br><small class="muted">' + esc(t.role) + ' · ' + esc(b.def.name) + '</small></div><button class="iconbtn" data-act="call" data-n="' + esc(t.who) + '" aria-label="Call">' + ic('phone') + '</button><a class="iconbtn" href="#/bonds/' + b.id + '" aria-label="Open bond">' + ic('bond') + '</a></div>' +
      '<div class="msgs" id="msgs" aria-live="polite">' + msgsHtml(t) + '</div>' +
      '<form class="composer" id="composer"><div class="bar"><span class="lbl-s">Templates</span>' + [['court', 'Court'], ['pay', 'Payment'], ['checkin', 'Check-in'], ['release', 'Release']].map(function (x) { return '<button type="button" class="btn xs" data-act="useTpl" data-k="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button type="button" class="btn xs" data-act="aiDraft">' + ic('spark', 'xs') + 'Draft with AI</button><span style="flex:1"></span><div class="seg" id="mlang">' + ['EN', 'ES'].map(function (l) { return '<button type="button" data-act="msgLang" data-l="' + l + '" class="' + (lang === l ? 'on' : '') + '" style="height:24px;font-size:12px">' + l + '</button>'; }).join('') + '</div></div><div class="row"><textarea class="input" id="mtxt" placeholder="Text ' + esc(t.who.split(' ')[0]) + '…" aria-label="Message"></textarea><button class="btn dark" aria-label="Send">' + ic('send', 'sm') + '</button></div></form></div>' +
      '<aside class="ctx"><div class="eyebrow">Bond</div><h3 class="mt">' + b.id + '</h3><p class="muted" style="font-size:13px;margin:4px 0 12px">' + esc(b.charges[0].d) + '</p>' + TB.statusChip(b.status) + '<div class="divider"></div><dl class="kv" style="grid-template-columns:90px 1fr;font-size:13px"><dt>Next court</dt><dd>' + (n ? TB.d(n.date) + ' · ' + n.time : '—') + '</dd><dt>Balance</dt><dd class="mono">' + money(b.balance) + '</dd><dt>Check-in</dt><dd>' + (b.lastCheck ? TB.when(b.lastCheck) : '—') + '</dd><dt>Agent</dt><dd>' + esc(b.agent.name) + '</dd><dt>Language</dt><dd>' + (t.lang === 'ES' ? 'Spanish' : 'English') + '</dd></dl><div class="divider"></div><button class="btn sm block" data-act="pay" data-id="' + b.id + '">' + ic('card', 'xs') + 'Record payment</button><button class="btn sm block mt" data-act="sendDoc" data-id="' + b.id + '">' + ic('pen', 'xs') + 'Send for signature</button><button class="btn sm block mt" data-act="reqCheckin" data-id="' + b.id + '">' + ic('pin', 'xs') + 'Request check-in</button></aside></div>';
    return { title: 'Messages', crumbs: [[D.agency.short, '#/'], ['Messages']], html: html, mount: function () {
      var m = $('#msgs'); m.scrollTop = m.scrollHeight; TB.refreshNav();
      $('#tq').addEventListener('input', function (e) { $('#tlist').innerHTML = threadList(e.target.value); });
      var ta = $('#mtxt');
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } });
      $('#composer').addEventListener('submit', function (e) {
        e.preventDefault(); var txt = ta.value.trim(); if (!txt) return; ta.value = ''; ta.style.height = '';
        t.msgs.push({ dir: 'out', text: txt, at: new Date() }); m.insertAdjacentHTML('beforeend', '<div class="msg out">' + esc(txt) + '<span class="mt">' + TB.t(new Date()) + ' · Delivered</span></div>'); m.scrollTop = m.scrollHeight; $('#tlist').innerHTML = threadList();
        clientAnswers(t);
      });
    } };
  };
  /* The client's answer is written by the AI from this bond and this thread. */
  function clientAnswers(t) {
    var here = function () { return S.thread === t.id && $('#msgs'); }, n = t.asked = (t.asked || 0) + 1;
    setTimeout(function () { if (n === t.asked && here() && !$('#typing')) { $('#msgs').insertAdjacentHTML('beforeend', '<div class="typing" id="typing"><i></i><i></i><i></i></div>'); $('#msgs').scrollTop = 1e6; } }, 900);
    TB.clientReply(t).then(function (d) {
      if (n !== t.asked) return; // a newer text went out: only its answer counts
      t.asked++; var ty = $('#typing'); if (ty) ty.remove();
      if (!d) { TB.toast('No reply yet', 'The AI playing this client is busy. Send another text in a moment.'); return; }
      t.msgs.push({ dir: 'in', text: d.reply, at: new Date() });
      if (here()) { $('#msgs').insertAdjacentHTML('beforeend', '<div class="msg in">' + esc(d.reply) + '<span class="mt">' + TB.t(new Date()) + '</span></div>'); $('#msgs').scrollTop = 1e6; }
      else { t.unread++; TB.refreshNav(); TB.toast('New message', t.who + ': ' + d.reply, { href: '#/messages?t=' + t.id, cta: 'Reply' }); }
      if ($('#tlist')) $('#tlist').innerHTML = threadList();
    });
  }
  A.aiDraft = function (el) {
    var t = D.threads.find(function (x) { return x.id === S.thread; }) || D.threads[0], ta = $('#mtxt'), was = ta.value;
    el.disabled = true; ta.placeholder = 'Writing…';
    TB.draftReply(t, $('#mlang .on').getAttribute('data-l')).then(function (d) {
      el.disabled = false; ta.placeholder = 'Text ' + t.who.split(' ')[0] + '…';
      if (S.thread !== t.id || !ta.isConnected || ta.value !== was) return;
      if (!d) { TB.toast('Couldn’t write a draft', 'The AI is busy. Try again in a moment.'); return; }
      ta.value = d.reply; ta.style.height = Math.min(ta.scrollHeight + 2, 140) + 'px'; ta.focus();
    });
  };
  A.openThread = function (el) { S.thread = el.getAttribute('data-t'); S.msgLang = null; TB.render(true); $('#inbox').classList.remove('list-on'); };
  A.backThreads = function () { $('#inbox').classList.add('list-on'); };
  A.useTpl = function (el) { var t = D.threads.find(function (x) { return x.id === S.thread; }); var l = ($('#mlang .on') || {}).getAttribute ? $('#mlang .on').getAttribute('data-l') : t.lang; $('#mtxt').value = TB.tplText(el.getAttribute('data-k'), l, t.bond); $('#mtxt').focus(); };
  A.msgLang = function (el) { S.msgLang = el.getAttribute('data-l'); $$('#mlang button').forEach(function (b) { b.classList.toggle('on', b === el); }); };
  A.newMsg = function () { TB.modal('New message', 'Text anyone on a bond from your agency number.', '<div class="field"><label for="nmto">To</label><select class="input" id="nmto">' + D.bonds.filter(function (b) { return b.status === 'Active'; }).slice(0, 20).map(function (b) { return '<option>' + esc(b.def.name) + ' (defendant)</option><option>' + esc(b.cosigners[0].name) + ' (cosigner)</option>'; }).join('') + '</select></div><div class="field mt"><label for="nmb">Message</label><textarea class="input" id="nmb" placeholder="Type a message…"></textarea></div>', '<button class="btn" data-act="close">Cancel</button><button class="btn dark" data-act="doNewMsg">' + ic('send', 'sm') + 'Send</button>'); };
  A.doNewMsg = function () { var to = $('#nmto').value.replace(/ \(.*/, ''); TB.close(); TB.toast('Text sent to ' + to, 'Replies will appear in this inbox.', { tone: 'g' }); };
})();
