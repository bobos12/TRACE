/* TRACE Bail demo — the AI in the CRM. The copilot answers from a snapshot of
   the sample data on screen; in the inbox the client's replies and the drafts
   are written live. Knowledge: src/lib/demo-assistants/trace-bail.ts. */
(function () {
  'use strict';
  var TB = window.TB, D = window.BAIL, money = TB.money;
  var sum = function (a, f) { return a.reduce(function (s, x) { return s + f(x); }, 0); };
  var by = function (s) { return D.bonds.filter(function (b) { return b.status === s; }); };
  var days = function (d) { return Math.round((new Date(d).setHours(0, 0, 0, 0) - D.today) / 86400000); };
  var dt = function (d) { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

  function bondLine(b) {
    var n = TB.nextCourt(b);
    return [b.id, b.def.name, b.county, money(b.amount), 'risk ' + b.risk, 'balance ' + money(b.balance) + (b.pastDue ? ' PAST DUE' : ''),
      n ? 'court ' + dt(n.date) + ' ' + n.time + ' (in ' + days(n.date) + 'd)' : 'no court set',
      b.lastCheck ? 'last check-in ' + -days(b.lastCheck) + 'd ago' : 'no check-in', b.agent.first].join(' | ');
  }

  function snapshot() {
    var act = by('Active'), missed = D.checkins.filter(function (c) { return c.status === 'Missed'; }), past = act.filter(function (b) { return b.pastDue; });
    var month = D.payments.filter(function (p) { return p.at.getMonth() === D.today.getMonth() && p.at.getFullYear() === D.today.getFullYear(); });
    var soon = function (n) { return act.filter(function (b) { var c = TB.nextCourt(b); return c && days(c.date) >= 0 && days(c.date) <= n; }); };
    var list = function (a, f) { return a.map(f).join('\n') || 'none'; };
    return [
      'AGENCY: ' + D.agency.name + ', ' + D.agency.city + '. Agents: ' + D.agents.map(function (a) { return a.name + ' (' + a.role + (a.onCall ? ', on call' : '') + ')'; }).join('; '),
      'TOTALS: active bonds ' + act.length + '; active exposure ' + money(sum(act, function (b) { return b.amount; })) + '; unpaid premium balance on active bonds ' + money(sum(act, function (b) { return b.balance; })) +
        '; past-due bonds ' + past.length + ' owing ' + money(sum(past, function (b) { return b.balance; })) + '; collected this month ' + money(sum(month, function (p) { return p.amount; })) +
        '; pending ' + by('Pending').length + '; exonerated ' + by('Exonerated').length + '; forfeitures ' + by('Forfeiture').length + '; court today ' + soon(0).length + '; court within 7 days ' + soon(7).length + '; missed check-ins ' + missed.length,
      'FORFEITURES:\n' + list(by('Forfeiture'), function (b) { var c = b.courtDates[b.courtDates.length - 1]; return b.id + ' | ' + b.def.name + ' | ' + money(b.amount) + ' | missed court ' + dt(c.date) + ' | collateral ' + (b.collateral || 'none'); }),
      'MISSED CHECK-INS:\n' + list(missed, function (c) { return c.bond.id + ' | ' + c.bond.def.name + ' | last ' + -days(c.at) + 'd ago'; }),
      'PENDING:\n' + list(by('Pending'), function (b) { return b.id + ' | ' + b.def.name + ' | ' + money(b.amount) + ' | waiting on cosigner ' + b.cosigners[0].name; }),
      'OPEN LEADS (newest first):\n' + list(D.leads.filter(function (l) { return l.stage !== 'Posted'; }).slice(0, 14), function (l) { return [l.id, l.stage, l.def, 'caller ' + l.caller + ' (' + l.rel + ')', l.jail.name, money(l.amount), l.source, TB.rel(l.at), l.lang, l.agent ? l.agent.first : 'unassigned'].join(' | '); }),
      'PAYMENTS (latest):\n' + list(D.payments.slice(0, 8), function (p) { return dt(p.at) + ' | ' + p.by + ' | ' + money(p.amount) + ' | ' + p.method + ' | ' + p.bond.id; }),
      'POWERS AVAILABLE: ' + D.powers.map(function (p) { return p.surety.name + ' ' + money(p.limit) + ': ' + p.avail; }).join('; '),
      'LAST MONTH: ' + D.written[10] + ' bonds written, premium ' + money(D.premiumSeries[10]) + ', appearance rate ' + D.appearance[10] + '%. THIS MONTH SO FAR: ' + D.written[11] + ' written, premium ' + money(D.premiumSeries[11]) + ', appearance ' + D.appearance[11] + '%',
      'ACTIVE BONDS (highest risk first):\n' + list(act.slice().sort(function (a, b) { return b.risk - a.risk; }), bondLine),
    ].join('\n\n');
  }

  var go = function (k, en, es) { return { href: '#/' + k, en: en, es: es }; };
  var chat = window.traceChat.mount({
    site: 'trace-bail', label: 'TRACE Bail demo', report: false,
    name: 'TRACE copilot', status: 'AI · reads this agency’s sample data', note: 'AI on sample data. It reads, it doesn’t change records.',
    placeholder: 'Ask about bonds, money, court…',
    greeting: 'Hi Daniel. I can see every bond, payment, court date and lead in here. What do you want to know?',
    chips: ['Who should I call first today?', 'Who is past due?', 'Who has court this week?'],
    page: function () { return TB.cur || 'dash'; }, context: snapshot,
    actions: {
      bonds: go('bonds', 'Open bonds', 'Abrir fianzas'), 'new': go('new', 'Write a bond', 'Nueva fianza'), leads: go('leads', 'Open leads', 'Abrir prospectos'), court: go('court', 'Court calendar', 'Calendario de corte'),
      checkins: go('checkins', 'Check-ins', 'Registros'), messages: go('messages', 'Messages', 'Mensajes'), payments: go('payments', 'Payments', 'Pagos'), documents: go('documents', 'E-sign documents', 'Documentos'),
      powers: go('powers', 'Powers & sureties', 'Poderes y afianzadoras'), risk: go('risk', 'Risk & forfeitures', 'Riesgo'), reports: go('reports', 'Reports', 'Reportes'), team: go('team', 'Team & on-call', 'Equipo'), automations: go('automations', 'Automations', 'Automatizaciones'),
      walkthrough: { href: '/contact', target: '_top', en: 'Book a walkthrough', es: 'Agendar una demostración', main: true },
    },
    theme: { bg: 'var(--raised)', ink: 'var(--ink)', head: 'var(--inverse)', 'head-ink': 'var(--ink-inv)', accent: 'var(--nuqta)', 'accent-ink': 'var(--on-nuqta)', soft: 'var(--sunken)', line: 'var(--line)', edge: 'var(--line-strong)', font: 'var(--sans)', r: '8px', round: '4px' },
  });
  TB.actions.copilot = function (el) { chat.open({ currentTarget: el }); };

  /* ---------- inbox ---------- */
  function about(t) {
    var b = t.bond, n = TB.nextCourt(b);
    return ['Client: ' + t.who + ', ' + t.role + '. Language: ' + (t.lang === 'ES' ? 'Spanish' : 'English') + '.',
      'Bond ' + b.id + ' for ' + b.def.name + ': ' + money(b.amount) + ', ' + b.status + '. Charge: ' + b.charges[0].d + '. Jail: ' + b.jail.full + '.',
      'Next court: ' + (n ? n.date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + n.time + ', ' + b.court : 'none scheduled') + '.',
      'Balance: ' + money(b.balance) + (b.plan ? ', ' + b.plan.freq.toLowerCase() + ' payments of ' + money(b.plan.amount) : '') + (b.pastDue ? ', past due' : '') + '.',
      'Check-ins: ' + b.checkFreq.toLowerCase() + (b.lastCheck ? ', last on ' + dt(b.lastCheck) : '') + '. Agent: ' + b.agent.name + '. Office: ' + D.agency.phone + '.'].join('\n');
  }
  var turns = function (t, me) { return t.msgs.slice(-18).map(function (m) { return { role: m.dir === me ? 'assistant' : 'user', text: m.text }; }); };

  /** The client's answer to what the agent just sent. Null when the AI is unreachable. */
  TB.clientReply = function (t) {
    return window.traceChat.ask({ site: 'trace-bail-client', page: 'messages', context: about(t), messages: turns(t, 'in') });
  };
  /** The agent's next text, for them to edit and send. */
  TB.draftReply = function (t, lang) {
    var msgs = turns(t, 'out');
    msgs.push({ role: 'user', text: '[To the writer, not from the client] Write the agent’s next text now, in ' + (lang === 'ES' ? 'Spanish' : 'English') + '.' });
    return window.traceChat.ask({ site: 'trace-bail-draft', page: 'messages', context: about(t), messages: msgs });
  };
})();
