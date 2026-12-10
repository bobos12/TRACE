/* TRACE Bail demo — sample data. Every person, agency, case, number and
   surety here is fictional; phone numbers use the 555-01xx fiction range.
   Dates are generated relative to today so the demo always looks current. */
(function () {
  'use strict';
  var seed = 20261210;
  function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }

  var T = new Date(); T.setHours(0, 0, 0, 0);
  function day(n, h, m) { var d = new Date(T); d.setDate(d.getDate() + n); if (h != null) d.setHours(h, m || 0, 0, 0); return d; }
  function ago(min) { return new Date(Date.now() - min * 60000); }

  var agency = {
    name: 'Ironwood Bail Bonds', short: 'Ironwood', city: 'Houston, TX', phone: '(713) 555-0147',
    license: 'TX License #00000', counties: ['Harris', 'Fort Bend', 'Montgomery']
  };

  var agents = [
    { id: 'a1', name: 'Daniel Reyes', first: 'Daniel', role: 'Owner · Licensed agent', phone: '(713) 555-0147', lic: 'TX-00000', tone: 1, onCall: true, langs: 'EN · ES' },
    { id: 'a2', name: 'Alicia Moreno', first: 'Alicia', role: 'Licensed agent', phone: '(713) 555-0152', lic: 'TX-00001', tone: 3, onCall: true, langs: 'EN · ES' },
    { id: 'a3', name: 'Marcus Bell', first: 'Marcus', role: 'Licensed agent', phone: '(713) 555-0163', lic: 'TX-00002', tone: 4, onCall: false, langs: 'EN' },
    { id: 'a4', name: 'Tanya Nguyen', first: 'Tanya', role: 'Office manager', phone: '(713) 555-0171', lic: '—', tone: 2, onCall: false, langs: 'EN · VI' },
    { id: 'a5', name: 'Jorge Salinas', first: 'Jorge', role: 'Recovery agent', phone: '(713) 555-0188', lic: 'TX-00003', tone: 5, onCall: false, langs: 'EN · ES' }
  ];

  var jails = [
    { id: 'j1', name: 'Harris County JPC', full: 'Harris County Joint Processing Center', county: 'Harris', addr: '700 N San Jacinto St, Houston', release: '4–8 h', x: 52, y: 52 },
    { id: 'j2', name: 'Fort Bend County Jail', full: 'Fort Bend County Jail', county: 'Fort Bend', addr: '1410 Williams Way Blvd, Richmond', release: '3–6 h', x: 26, y: 74 },
    { id: 'j3', name: 'Montgomery County Jail', full: 'Montgomery County Jail', county: 'Montgomery', addr: '1 Criminal Justice Dr, Conroe', release: '2–5 h', x: 48, y: 14 }
  ];

  var courts = {
    Harris: ['Harris County Criminal Court at Law No. 4', 'Harris County Criminal Court at Law No. 9', '177th District Court', '230th District Court', '338th District Court'],
    'Fort Bend': ['Fort Bend County Court at Law No. 2', '240th District Court', '268th District Court'],
    Montgomery: ['Montgomery County Court at Law No. 3', '221st District Court', '410th District Court']
  };

  var sureties = [
    { id: 's1', name: 'Lone Star Surety Co.', prefix: 'LSS', limit: 250000 },
    { id: 's2', name: 'Bayou Indemnity Group', prefix: 'BIG', limit: 100000 },
    { id: 's3', name: 'Gulf Coast Casualty', prefix: 'GCC', limit: 50000 }
  ];

  var charges = [
    { d: 'Driving while intoxicated, 1st', l: 'MB', amt: [1000, 2500] },
    { d: 'Driving while intoxicated, 2nd', l: 'MA', amt: [2500, 5000] },
    { d: 'Possession of controlled substance', l: 'SJF', amt: [3000, 10000] },
    { d: 'Assault causing bodily injury', l: 'MA', amt: [2000, 5000] },
    { d: 'Theft of property $750–$2,500', l: 'MA', amt: [1000, 3000] },
    { d: 'Burglary of a vehicle', l: 'MA', amt: [1500, 4000] },
    { d: 'Evading arrest', l: 'MA', amt: [1500, 3500] },
    { d: 'Unlawful carrying of a weapon', l: 'MA', amt: [2000, 5000] },
    { d: 'Burglary of a habitation', l: 'F2', amt: [15000, 40000] },
    { d: 'Aggravated assault', l: 'F2', amt: [25000, 75000] },
    { d: 'Fraudulent use of identifying info', l: 'F3', amt: [10000, 20000] },
    { d: 'Possession w/ intent to deliver', l: 'F1', amt: [30000, 100000] },
    { d: 'Criminal mischief $750–$2,500', l: 'MA', amt: [1000, 2500] },
    { d: 'Driving while license invalid', l: 'MB', amt: [500, 1500] }
  ];

  var firsts = ['Luis', 'Maria', 'James', 'Ashley', 'Carlos', 'Jasmine', 'Michael', 'Brittany', 'Jose', 'Destiny', 'Anthony', 'Vanessa', 'David', 'Kayla', 'Juan', 'Tiffany', 'Christopher', 'Gabriela', 'Brandon', 'Monique', 'Miguel', 'Crystal', 'Tyler', 'Alejandra', 'Kevin', 'Diana', 'Robert', 'Erica', 'Andre', 'Sofia', 'Derrick', 'Yesenia', 'Ricardo', 'Amber', 'Terrence', 'Paola', 'Hector', 'Shanice', 'Eric', 'Lorena'];
  var lasts = ['Hernandez', 'Johnson', 'Garcia', 'Williams', 'Martinez', 'Brown', 'Lopez', 'Davis', 'Gonzalez', 'Jackson', 'Rodriguez', 'Thomas', 'Ramirez', 'Washington', 'Flores', 'Harris', 'Castillo', 'Robinson', 'Vargas', 'Mitchell', 'Delgado', 'Carter', 'Mendoza', 'Coleman', 'Ortiz', 'Bryant', 'Rios', 'Simmons', 'Navarro', 'Pham'];
  var rels = ['Mother', 'Father', 'Wife', 'Husband', 'Sister', 'Brother', 'Aunt', 'Girlfriend', 'Grandmother', 'Employer', 'Cousin', 'Partner'];
  var streets = ['Bellaire Blvd', 'Westheimer Rd', 'Airline Dr', 'Telephone Rd', 'Gessner Rd', 'Irvington Blvd', 'Fondren Rd', 'Wallisville Rd', 'Aldine Bender Rd', 'Bissonnet St', 'Hillcroft Ave', 'Jensen Dr'];
  var cities = { Harris: ['Houston', 'Pasadena', 'Baytown', 'Humble', 'Katy'], 'Fort Bend': ['Sugar Land', 'Richmond', 'Rosenberg', 'Missouri City'], Montgomery: ['Conroe', 'The Woodlands', 'Spring', 'Magnolia'] };
  var times = ['8:30 AM', '9:00 AM', '9:00 AM', '10:00 AM', '1:30 PM', '2:00 PM'];
  var usedNames = {};

  function phone() { return '(' + pick(['713', '832', '281', '346']) + ') 555-01' + String(int(0, 99)).padStart(2, '0'); }
  function person() {
    var f, l, k; do { f = pick(firsts); l = pick(lasts); k = f + l; } while (usedNames[k]); usedNames[k] = 1;
    return { first: f, last: l, name: f + ' ' + l };
  }
  function round(n, s) { return Math.round(n / s) * s; }

  var bonds = [];
  var statuses = [].concat(Array(46).fill('Active'), Array(6).fill('Pending'), Array(14).fill('Exonerated'), Array(4).fill('Forfeiture'), Array(2).fill('Surrendered'));
  for (var i = 0; i < statuses.length; i++) {
    var st = statuses[i];
    var p = person();
    var county = rnd() < 0.62 ? 'Harris' : (rnd() < 0.55 ? 'Fort Bend' : 'Montgomery');
    var jail = jails.find(function (j) { return j.county === county; });
    var ch = [pick(charges)]; if (rnd() < 0.22) ch.push(pick(charges));
    var amount = ch.reduce(function (s, c) { return s + round(int(c.amt[0], c.amt[1]), 500); }, 0);
    var premium = Math.max(100, Math.round(amount * 0.10));
    var postedDays = st === 'Pending' ? 0 : st === 'Exonerated' ? -int(60, 300) : -int(2, 140);
    var posted = day(postedDays, int(0, 23), pick([0, 15, 30, 45]));
    var down = st === 'Pending' ? 0 : Math.min(premium, round(premium * (rnd() < 0.35 ? 1 : (0.25 + rnd() * 0.35)), 25));
    var collected = down;
    if (st !== 'Pending' && down < premium) collected = Math.min(premium, down + round((premium - down) * rnd() * 0.85, 25));
    if (st === 'Exonerated') collected = premium;
    var balance = premium - collected;
    var plan = balance > 0 ? { installments: Math.ceil(balance / Math.max(50, round(premium * 0.08, 25))), amount: Math.min(balance, Math.max(50, round(premium * 0.08, 25))), freq: pick(['Weekly', 'Bi-weekly', 'Monthly']) } : null;
    var pastDue = plan && rnd() < 0.24;
    if (plan) plan.next = pastDue ? day(-int(2, 16)) : day(int(1, 20));
    var surety = amount > 50000 ? sureties[0] : pick(sureties);
    var court = pick(courts[county]);
    var cdates = [];
    var nCourt = st === 'Exonerated' ? int(2, 4) : int(1, 3);
    for (var c = 0; c < nCourt; c++) {
      var offs;
      if (st === 'Exonerated') offs = Math.min(postedDays + 20 + c * int(20, 50), -int(3, 30) - (nCourt - c) * 5);
      else if (c === nCourt - 1) offs = st === 'Forfeiture' ? -int(3, 40) : (st === 'Pending' ? int(8, 30) : int(0, 45));
      else offs = postedDays + 14 + c * int(14, 30);
      if (st !== 'Exonerated' && offs > 0 && c < nCourt - 1) offs = -int(1, 20);
      var cd = day(offs);
      var cst = offs < 0 ? 'Appeared' : 'Scheduled';
      if (st === 'Forfeiture' && c === nCourt - 1) cst = 'Missed';
      cdates.push({ date: cd, time: pick(times), court: court, type: c === 0 ? 'Arraignment' : pick(['Pre-trial', 'Status hearing', 'Docket call', 'Plea hearing']), status: cst });
    }
    cdates.sort(function (a, b) { return a.date - b.date; });
    var cos = [];
    var nCos = st === 'Pending' ? 1 : int(1, 2);
    for (var k = 0; k < nCos; k++) { var cp = person(); cos.push({ name: cp.name, first: cp.first, rel: pick(rels), phone: phone(), signed: st !== 'Pending' || k > 0, employer: pick(['H-E-B', 'Memorial Hermann', 'Self-employed', 'Port of Houston', 'METRO', 'Walmart', 'Texas Children’s', 'Home Depot', 'Retired']) }); }
    var checkFreq = amount >= 10000 ? 'Weekly' : 'Bi-weekly';
    var lastCheck = st === 'Active' ? (rnd() < 0.12 ? -int(9, 18) : -int(0, 6)) : null;
    var lang = /Hernandez|Garcia|Martinez|Lopez|Gonzalez|Rodriguez|Ramirez|Flores|Castillo|Vargas|Delgado|Mendoza|Ortiz|Rios|Navarro/.test(p.last) && rnd() < 0.6 ? 'ES' : 'EN';
    var risk = Math.min(98, Math.max(4, Math.round(
      (amount > 20000 ? 18 : 6) + (pastDue ? 22 : 0) + (lastCheck != null && lastCheck < -8 ? 30 : 0) + (st === 'Forfeiture' ? 50 : 0) + rnd() * 22)));
    var num = 1090 + statuses.length - i;
    bonds.push({
      id: 'IB-' + String(posted.getFullYear()).slice(2) + '-' + num,
      num: num,
      def: { first: p.first, last: p.last, name: p.name, dob: new Date(1965 + int(0, 40), int(0, 11), int(1, 28)), phone: phone(), addr: int(1100, 9800) + ' ' + pick(streets) + ', ' + pick(cities[county]) + ', TX', lang: lang, spn: String(int(2000000, 3999999)), employer: pick(['Unemployed', 'Self-employed', 'H-E-B', 'Amazon DSP', 'Construction', 'Restaurant', 'Auto body shop', 'Student', 'Warehouse']) },
      charges: ch, amount: amount, premium: premium, collected: collected, balance: balance, plan: plan, pastDue: !!pastDue,
      status: st, county: county, jail: jail, court: court, cause: (county === 'Harris' ? '2' : county === 'Fort Bend' ? '25-CCR-' : '25-0') + int(100000, 999999),
      agent: pick(agents.slice(0, 3)), surety: surety, power: surety.prefix + '-' + int(100000, 999999),
      posted: posted, courtDates: cdates, cosigners: cos, checkFreq: checkFreq, lastCheck: lastCheck == null ? null : day(lastCheck, int(8, 19), int(0, 59)),
      collateral: amount >= 20000 ? pick(['2019 Ford F-150 title', 'Property lien · 3BR home', 'Cash deposit $5,000', '2021 Toyota Camry title']) : null,
      risk: risk, notes: []
    });
  }
  // Make a few rows land on today and tomorrow for a lively dashboard.
  var actives = bonds.filter(function (b) { return b.status === 'Active'; });
  [0, 0, 0, 0, 1, 1, 1, 2, 2, 3].forEach(function (d, n) {
    var b = actives[n * 3 + 1]; if (!b) return;
    var last = b.courtDates[b.courtDates.length - 1];
    last.date = day(d); last.status = 'Scheduled'; last.time = times[n % times.length];
  });

  // Check-ins
  var checkins = [];
  actives.forEach(function (b, n) {
    if (!b.lastCheck) return;
    var missed = b.lastCheck < day(-8);
    checkins.push({ bond: b, at: b.lastCheck, method: pick(['App · selfie + GPS', 'App · selfie + GPS', 'Text reply', 'Phone call', 'Office visit']), status: missed ? 'Missed' : 'On time', x: 18 + rnd() * 66, y: 14 + rnd() * 70, due: missed ? day(-int(1, 4)) : day(int(1, 10)) });
  });
  checkins.sort(function (a, b) { return b.at - a.at; });

  // Payments ledger
  var payments = [];
  bonds.forEach(function (b) {
    if (b.status === 'Pending') return;
    var left = b.collected;
    var first = Math.min(left, Math.max(100, round(b.premium * 0.3, 25)));
    if (first > 0) { payments.push({ bond: b, amount: first, at: new Date(b.posted.getTime() + 30 * 60000), method: pick(['Card', 'Card', 'Zelle', 'Cash', 'Zelle']), by: b.cosigners[0].name, kind: 'Down payment' }); left -= first; }
    var d = 7;
    while (left > 0) { var a = Math.min(left, b.plan ? b.plan.amount : left); var at = new Date(b.posted.getTime() + d * 86400000); if (at > new Date()) break; payments.push({ bond: b, amount: a, at: at, method: pick(['Card', 'Zelle', 'Card', 'ACH', 'Cash']), by: pick([b.cosigners[0].name, b.def.name]), kind: 'Installment' }); left -= a; d += b.plan && b.plan.freq === 'Weekly' ? 7 : 14; }
  });
  payments.sort(function (a, b) { return b.at - a.at; });
  payments.forEach(function (p, n) { p.id = 'PMT-' + (88420 - n); });

  // Leads (intake pipeline)
  var stages = ['New', 'Contacted', 'Qualifying', 'Paperwork', 'Posted'];
  var leadSrc = ['Website form', 'AI assistant', 'Phone call', 'AI assistant', 'Referral', 'Google call', 'Website form'];
  var leads = [];
  var leadMins = [4, 11, 26, 48, 70, 95, 130, 180, 240, 320, 400, 520, 610, 760, 900, 1100];
  leadMins.forEach(function (m, n) {
    var p = person(), caller = person();
    var ch = pick(charges); var j = pick(jails);
    var stage = stages[Math.min(4, Math.floor(n / 3.4))];
    leads.push({ id: 'L-' + (5230 - n), def: p.name, caller: caller.name, rel: pick(rels), phone: phone(), jail: j, charge: ch.d, amount: round(int(ch.amt[0], ch.amt[1]), 500), source: leadSrc[n % leadSrc.length], stage: stage, at: ago(m), lang: n % 3 === 0 ? 'ES' : 'EN', agent: n % 4 === 0 ? null : agents[n % 3],
      note: pick(['Booked last night, waiting on bond amount.', 'Caller is the mother, can pay down today.', 'Wants payment plan, works at H-E-B.', 'Asked about collateral for felony bond.', 'Already has bond amount from the jail website.', 'Called from the Google listing at 2 a.m.']) });
  });

  // Message threads
  function mm(dir, text, minAgo, auto) { return { dir: dir, text: text, at: ago(minAgo), auto: !!auto }; }
  var threads = [];
  var tb = actives.slice(0, 9);
  threads.push({ id: 't1', bond: tb[0], who: tb[0].cosigners[0].name, role: 'Cosigner · ' + tb[0].cosigners[0].rel, lang: 'EN', unread: 2, msgs: [
    mm('out', 'Hi ' + tb[0].cosigners[0].first + ', this is Ironwood Bail Bonds. Reminder: ' + tb[0].def.first + ' has court on ' + fmtD(tb[0].courtDates[tb[0].courtDates.length - 1].date) + '. Reply C to confirm.', 1500, true),
    mm('in', 'C', 1490),
    mm('out', 'Thanks — confirmed. Your next payment of $' + (tb[0].plan ? tb[0].plan.amount : 100) + ' is due Friday. Pay here: ironwood.bail/pay', 1488, true),
    mm('in', 'Can I pay half Friday and the other half next week? Got paid late this week', 34),
    mm('in', 'Also does he need to bring anything to court?', 33)] });
  threads.push({ id: 't2', bond: tb[1], who: tb[1].def.name, role: 'Defendant', lang: 'ES', unread: 1, msgs: [
    mm('out', 'Hola ' + tb[1].def.first + ', le recordamos su cita en la corte: ' + fmtD(tb[1].courtDates[tb[1].courtDates.length - 1].date) + ', ' + tb[1].courtDates[tb[1].courtDates.length - 1].time + '. Responda C para confirmar.', 2900, true),
    mm('in', 'C. Gracias', 2880),
    mm('out', 'Es hora de su registro semanal. Abra el enlace y tome una selfie: ironwood.bail/checkin', 300, true),
    mm('in', 'Listo, ya me registré', 12)] });
  threads.push({ id: 't3', bond: tb[2], who: tb[2].cosigners[0].name, role: 'Cosigner · ' + tb[2].cosigners[0].rel, lang: 'EN', unread: 0, msgs: [
    mm('in', 'Hi, I signed the papers on my phone. Do you need my ID too?', 620),
    mm('out', 'Got your signature, thank you! Yes — please upload a photo of your ID here: ironwood.bail/id', 612),
    mm('in', 'Done', 600),
    mm('out', 'Perfect. ' + tb[2].def.first + ' should be released within 4–8 hours. We will text you the moment he is out.', 598)] });
  threads.push({ id: 't4', bond: tb[3], who: tb[3].def.name, role: 'Defendant', lang: 'EN', unread: 0, msgs: [
    mm('out', 'Your weekly check-in is due today. Tap to check in: ironwood.bail/checkin', 1440, true),
    mm('out', 'We have not received your check-in. Please check in today or call (713) 555-0147.', 60, true)] });
  threads.push({ id: 't5', bond: tb[4], who: tb[4].cosigners[0].name, role: 'Cosigner · ' + tb[4].cosigners[0].rel, lang: 'ES', unread: 0, msgs: [
    mm('out', 'Recibimos su pago de $150 por Zelle. ¡Gracias! Saldo pendiente: $' + tb[4].balance + '.', 4000, true),
    mm('in', 'Gracias Alicia, nos vemos el viernes', 3980)] });
  threads.push({ id: 't6', bond: tb[5], who: tb[5].def.name, role: 'Defendant', lang: 'EN', unread: 0, msgs: [
    mm('in', 'What time do I need to be at court tomorrow?', 5200),
    mm('out', tb[5].courtDates[tb[5].courtDates.length - 1].time + ' at ' + tb[5].court + '. Arrive 30 minutes early and dress business casual.', 5190)] });
  threads.push({ id: 't7', bond: tb[6], who: tb[6].cosigners[0].name, role: 'Cosigner · ' + tb[6].cosigners[0].rel, lang: 'EN', unread: 0, msgs: [
    mm('out', 'Your payment of $' + (tb[6].plan ? tb[6].plan.amount : 100) + ' is 3 days past due. Pay now: ironwood.bail/pay or reply CALL.', 7000, true),
    mm('in', 'CALL', 6990), mm('out', 'Marcus will call you in the next 10 minutes.', 6985)] });

  function fmtD(d) { return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); }

  // E-sign documents
  var templates = [
    { id: 'tp1', name: 'Indemnity agreement', pages: 4, who: 'Cosigner' },
    { id: 'tp2', name: 'Bail bond application', pages: 3, who: 'Defendant' },
    { id: 'tp3', name: 'Premium payment plan', pages: 2, who: 'Cosigner' },
    { id: 'tp4', name: 'Collateral receipt', pages: 1, who: 'Cosigner' },
    { id: 'tp5', name: 'Check-in & travel conditions', pages: 2, who: 'Defendant' },
    { id: 'tp6', name: 'Release of collateral', pages: 1, who: 'Cosigner' }
  ];
  var docs = [];
  var docStates = ['Completed', 'Completed', 'Completed', 'Viewed', 'Sent', 'Completed', 'Draft', 'Completed', 'Viewed', 'Completed', 'Sent', 'Completed', 'Declined', 'Completed', 'Completed', 'Viewed', 'Completed', 'Sent'];
  docStates.forEach(function (s, n) {
    var b = bonds[n * 3 % bonds.length]; var t = templates[n % templates.length];
    var signer = t.who === 'Cosigner' ? b.cosigners[0].name : b.def.name;
    var sent = ago(int(20, 9000));
    docs.push({ id: 'DOC-' + (31800 - n), tpl: t, bond: b, signer: signer, status: s, sent: sent, done: s === 'Completed' ? new Date(sent.getTime() + int(4, 240) * 60000) : null });
  });
  docs.sort(function (a, b) { return b.sent - a.sent; });

  // Power of attorney inventory
  var powers = [];
  sureties.forEach(function (s, si) {
    [1000, 2500, 5000, 10000, 15000, 25000, 50000, 100000, 250000].forEach(function (lim) {
      if (lim > s.limit) return;
      var total = lim <= 5000 ? 40 : lim <= 25000 ? 20 : 8;
      var used = int(Math.floor(total * 0.3), Math.floor(total * 0.85));
      var voided = int(0, 2);
      powers.push({ surety: s, limit: lim, total: total, used: used, voided: voided, avail: total - used - voided, range: s.prefix + '-' + (100000 + si * 30000 + lim / 100) + '…' });
    });
  });

  // Activity feed seed
  var feed = [
    { t: 'v', html: '<b>AI assistant</b> took a new lead · ' + leads[0].def + ', ' + leads[0].jail.name, at: ago(4) },
    { t: 'g', html: '<b>' + payments[0].by + '</b> paid $' + payments[0].amount + ' by ' + payments[0].method, at: ago(17) },
    { t: 'g', html: '<b>' + tb[1].def.name + '</b> checked in · selfie + GPS', at: ago(12) },
    { t: 'k', html: '<b>Alicia</b> posted bond ' + actives[0].id + ' · $' + actives[0].amount.toLocaleString(), at: ago(52) },
    { t: 'k', html: '<b>' + tb[2].cosigners[0].name + '</b> signed the indemnity agreement', at: ago(64) },
    { t: 'w', html: '<b>Court reminders</b> sent to 23 defendants and cosigners', at: ago(150) },
    { t: 'r', html: '<b>' + tb[3].def.name + '</b> missed a weekly check-in', at: ago(200) }
  ];

  var notifications = [
    { id: 'n1', icon: 'alert', tone: 'r', title: 'Missed check-in', text: tb[3].def.name + ' is 2 days late. Reminder sent automatically.', at: ago(60), href: '#/bonds/' + tb[3].id, unread: true },
    { id: 'n2', icon: 'spark', tone: 'v', title: 'New lead from the AI assistant', text: leads[0].caller + ' needs a bond for ' + leads[0].def + ' at ' + leads[0].jail.name + '.', at: ago(4), href: '#/leads', unread: true },
    { id: 'n3', icon: 'pen', tone: 'g', title: 'Document signed', text: tb[2].cosigners[0].name + ' signed the indemnity agreement.', at: ago(64), href: '#/documents', unread: true },
    { id: 'n4', icon: 'card', tone: 'w', title: 'Payment past due', text: '6 payment plans are past due. Reminders go out at 9:00 AM.', at: ago(300), href: '#/payments', unread: false },
    { id: 'n5', icon: 'gavel', tone: 'k', title: 'Court date changed', text: tb[5].def.name + ' was reset by the court. Reminders updated.', at: ago(900), href: '#/court', unread: false }
  ];

  // 12-month series for reports (sample)
  var months = [];
  for (var mo = 11; mo >= 0; mo--) { var dm = new Date(T.getFullYear(), T.getMonth() - mo, 1); months.push(dm); }
  var written = [38, 41, 36, 44, 47, 43, 52, 55, 49, 58, 61, 46];
  var premiumSeries = written.map(function (w, n) { return Math.round(w * (1180 + n * 22 + (n % 3) * 60)); });
  var appearance = [95.1, 95.8, 94.6, 96.2, 96.9, 96.4, 97.3, 97.1, 97.8, 97.6, 98.1, 98.4];

  window.BAIL = {
    today: T, day: day, ago: ago, agency: agency, agents: agents, jails: jails, courts: courts, sureties: sureties, charges: charges,
    bonds: bonds, checkins: checkins, payments: payments, leads: leads, stages: stages, threads: threads, templates: templates, docs: docs,
    powers: powers, feed: feed, notifications: notifications, months: months, written: written, premiumSeries: premiumSeries, appearance: appearance,
    rels: rels, person: person, phone: phone
  };
})();
