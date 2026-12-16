/*
 * The AI chat for TRACE's demos. Every reply comes from /api/demo-assistant
 * (Gemini; each demo's knowledge is in src/lib/demo-assistants/). Nothing is
 * scripted: if the AI can't answer, the chat says so and offers a retry.
 *
 *   traceChat.ask({ site, page, lang, messages, context }) → reply object, or null
 *   traceChat.mount({ site, label, name, greeting, chips, actions, theme, … }) → { open, close, send }
 *   traceChat.reporter(kind, label, page) → emails the conversation to the team once it goes quiet
 */
(function () {
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rid = function () { return (window.traceTrack && window.traceTrack.rid && window.traceTrack.rid()) || undefined; };

  function ask(o) {
    return fetch('/api/demo-assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site: o.site,
        page: String(o.page || 'home').replace(/[^\w-]/g, '').slice(0, 40),
        lang: o.lang,
        context: o.context ? String(o.context).slice(0, 16000) : undefined,
        messages: o.messages.slice(-24).map(function (m) { return { role: m.role, text: String(m.text).slice(0, 2000) }; }),
      }),
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.reply ? d : null; }).catch(function () { return null; });
  }

  function lead(kind, label, page, fields) {
    if (window.traceTrack) window.traceTrack('demo_form', { kind: kind });
    return fetch('/api/demo-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ kind: kind, site: label, page: String(page || 'home').slice(0, 40), sample: false, fields: fields, from: (document.referrer || '').slice(0, 300), rid: rid() }),
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }

  function reporter(kind, label, page) {
    var sent = 0, timer, log = [];
    function flush() {
      clearTimeout(timer);
      var asked = log.filter(function (m) { return m.role === 'user'; });
      if (!asked.length || log.length <= sent) return;
      sent = log.length;
      lead(kind, label, page(), {
        'First question': asked[0].text.slice(0, 2000),
        Messages: String(asked.length),
        Transcript: log.map(function (m) { return (m.role === 'user' ? 'Visitor: ' : 'Assistant: ') + m.text; }).join('\n\n').slice(-5800),
      });
    }
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
    return function (history) { log = history.slice(); clearTimeout(timer); timer = setTimeout(flush, 45000); };
  }

  var CSS = '.tc-fab{position:fixed;right:24px;bottom:24px;z-index:70;display:flex;align-items:center;gap:10px;min-height:52px;padding:0 20px 0 16px;border:0;cursor:pointer;background:var(--tc-accent);color:var(--tc-accent-ink);border-radius:var(--tc-round);font:600 15px/1 var(--tc-font);box-shadow:0 14px 30px -12px rgba(0,0,0,.5)}' +
    '.tc-fab svg,.tc-send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.tc{position:fixed;right:24px;bottom:24px;z-index:110;width:392px;max-width:calc(100vw - 32px);height:min(640px,calc(100dvh - 48px));display:flex;flex-direction:column;overflow:hidden;background:var(--tc-bg);color:var(--tc-ink);border:1px solid var(--tc-line);border-radius:var(--tc-r);font:400 15px/1.5 var(--tc-font);box-shadow:0 30px 70px -20px rgba(0,0,0,.55)}' +
    '.tc[hidden],.tc-fab[hidden]{display:none}.tc *{box-sizing:border-box}.tc button,.tc input{font:inherit;color:inherit}' +
    '.tc-h{display:flex;align-items:center;gap:12px;padding:14px 12px 14px 16px;background:var(--tc-head);color:var(--tc-head-ink)}.tc-h div{flex:1;min-width:0}.tc-h b{display:block;font-weight:600;line-height:1.3}.tc-h small{font-size:12.5px;opacity:.8}' +
    '.tc-x{width:44px;height:44px;border:0;background:none;cursor:pointer;font-size:24px!important;line-height:1}' +
    '.tc-b{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:10px}' +
    '.tc-m{max-width:86%;padding:10px 13px;border-radius:var(--tc-r);white-space:pre-line;overflow-wrap:anywhere}.tc-m.bot{align-self:flex-start;background:var(--tc-soft)}.tc-m.me{align-self:flex-end;background:var(--tc-head);color:var(--tc-head-ink)}.tc-m.sys{align-self:center;text-align:center;font-size:13px;opacity:.8;padding:2px 8px}' +
    '.tc-t{display:flex;gap:4px;padding:5px 0}.tc-t i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35;animation:tc-b 1.1s infinite}.tc-t i:nth-child(2){animation-delay:.15s}.tc-t i:nth-child(3){animation-delay:.3s}@keyframes tc-b{40%{opacity:1}}' +
    '.tc-a,.tc-q{display:flex;flex-wrap:wrap;gap:8px}.tc-q{padding:0 16px 12px}.tc-q:empty{display:none}' +
    '.tc-a a,.tc-a button,.tc-q button,.tc-cb button{display:inline-flex;align-items:center;min-height:40px;padding:6px 14px;border:1px solid var(--tc-edge);border-radius:var(--tc-round);background:none;color:inherit;text-decoration:none;font-size:14px!important;line-height:1.25;cursor:pointer;text-align:start}' +
    '.tc-a .main,.tc-cb button{background:var(--tc-accent);color:var(--tc-accent-ink)!important;border-color:var(--tc-accent);font-weight:600!important}' +
    '.tc-cb{display:grid;gap:8px;padding:12px;background:var(--tc-soft);border-radius:var(--tc-r)}.tc-cb button{justify-content:center}.tc-cb p{margin:0;font-size:13px}.tc-cb p:empty{display:none}' +
    '.tc-cb input,.tc-f input{width:100%;min-width:0;min-height:44px;padding:0 14px;background:var(--tc-bg);border:1px solid var(--tc-edge);border-radius:var(--tc-round);font-size:16px!important}' +
    '.tc-f{display:flex;gap:8px;padding:12px 16px 8px;border-top:1px solid var(--tc-line)}.tc-send{flex:none;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:var(--tc-round);background:var(--tc-accent);color:var(--tc-accent-ink)!important;cursor:pointer}' +
    '.tc-n{margin:0;padding:0 16px 12px;font-size:12px;opacity:.75;text-align:center}' +
    '.tc :focus-visible,.tc-fab:focus-visible{outline:2px solid var(--tc-ink);outline-offset:2px;box-shadow:none}.tc-h :focus-visible{outline-color:var(--tc-head-ink)}' +
    '@media(max-width:900px){.tc-fab{right:16px;bottom:calc(var(--tc-lift) + env(safe-area-inset-bottom,0px))}}' +
    '@media(max-width:600px){.tc{inset:0;width:100%;max-width:none;height:100dvh;border:0;border-radius:0}body.tc-on{overflow:hidden}}' +
    '@media(prefers-reduced-motion:reduce){.tc-t i{animation:none}}';

  /* Theme keys become CSS variables; any CSS value works, the demo's own variables included. */
  var THEME = { bg: '#fff', ink: '#14202e', head: '#14202e', 'head-ink': '#fff', accent: '#14202e', 'accent-ink': '#fff', soft: '#f1f1ee', line: '#dddddd', edge: '#8a8a85', font: 'inherit', r: '10px', round: '999px', lift: '84px' };

  function mount(cfg) {
    var T = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v[lang()] || v.en : v; };
    var lang = function () { return (cfg.lang && cfg.lang()) || 'en'; };
    var say = function (en, es) { return (lastLang || lang()) === 'es' ? es : en; };
    var page = cfg.page || function () { return 'home'; };
    var history = [], busy = false, lastLang = '', opener = null;
    var report = cfg.report === false ? null : reporter('chat', cfg.label, page);

    if (!document.getElementById('tc-css')) { var st = document.createElement('style'); st.id = 'tc-css'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.createElement('section');
    el.className = 'tc'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T(cfg.name));
    el.innerHTML = '<div class="tc-h"><div><b>' + esc(T(cfg.name)) + '</b><small>' + esc(T(cfg.status) || 'AI assistant · 24/7') + '</small></div><button type="button" class="tc-x" aria-label="Close chat">×</button></div>' +
      '<div class="tc-b" role="log" aria-live="polite"></div><div class="tc-q"></div>' +
      '<form class="tc-f"><input maxlength="1500" autocomplete="off" placeholder="' + esc(T(cfg.placeholder || { en: 'Type your question', es: 'Escriba su pregunta' })) + '" aria-label="Message"><button class="tc-send" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
      '<p class="tc-n">' + esc(T(cfg.note) || '') + '</p>';
    document.body.appendChild(el);
    var fab = null;
    if (cfg.fab) {
      fab = document.createElement('button'); fab.type = 'button'; fab.className = 'tc-fab';
      fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>' + esc(T(cfg.fab)) + '</span>';
      fab.addEventListener('click', open); document.body.appendChild(fab);
    }
    [el, fab].forEach(function (n) { if (n) Object.keys(THEME).forEach(function (k) { n.style.setProperty('--tc-' + k, (cfg.theme && cfg.theme[k]) || THEME[k]); }); });

    var q = function (s) { return el.querySelector(s); };
    var box = q('.tc-b'), quick = q('.tc-q'), input = q('.tc-f input');
    var end = function () { box.scrollTop = box.scrollHeight; };
    function add(cls, text) { var m = document.createElement('div'); m.className = 'tc-m ' + cls; m.textContent = text; box.appendChild(m); end(); return m; }
    function chips(list) { quick.innerHTML = (list || []).map(function (c) { return '<button type="button">' + esc(c) + '</button>'; }).join(''); end(); }

    function actions(keys) {
      var row = document.createElement('div'); row.className = 'tc-a';
      keys.forEach(function (k) {
        var a = cfg.actions[k]; if (!a) return;
        var b = document.createElement(a.href ? 'a' : 'button');
        b.textContent = say(a.en, a.es || a.en); if (a.main) b.className = 'main';
        if (a.href) { b.href = a.href; if (a.target) b.target = a.target; if (!/^tel:/.test(a.href) && innerWidth <= 600) b.addEventListener('click', function () { close(); }); }
        else { b.type = 'button'; b.addEventListener('click', function () { row.remove(); callback(); }); }
        row.appendChild(b);
      });
      if (row.children.length) { box.appendChild(row); end(); }
    }

    /* Name and number go in a form, never to the model. */
    function callback() {
      var f = document.createElement('form'); f.className = 'tc-cb'; f.noValidate = true;
      var field = function (n, label, extra) { return '<input name="' + n + '" placeholder="' + label + '" aria-label="' + label + '" ' + extra + '>'; };
      f.innerHTML = field('name', say('Your name', 'Su nombre'), 'autocomplete="name" maxlength="120"') + field('phone', say('Phone number', 'Teléfono'), 'type="tel" autocomplete="tel" maxlength="40"') + '<p role="alert"></p><button>' + say('Call me back', 'Llámenme') + '</button>';
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = f.elements.name.value.trim(), phone = f.elements.phone.value.trim();
        if (!name || phone.replace(/\D/g, '').length < 10) { f.querySelector('p').textContent = say('Add your name and a 10-digit phone number.', 'Escriba su nombre y un teléfono de 10 dígitos.'); return; }
        f.querySelector('button').disabled = true;
        lead('callback', cfg.label, page(), { Name: name, Phone: phone, Conversation: history.map(function (m) { return (m.role === 'user' ? 'Visitor: ' : 'Assistant: ') + m.text; }).join('\n').slice(-5000) || '-' }).then(function (ok) {
          if (!ok) { f.querySelector('button').disabled = false; f.querySelector('p').textContent = say('That didn’t send. Please try again.', 'No se pudo enviar. Intente de nuevo.'); return; }
          f.remove(); add('sys', say('✓ Request sent. This is a demo, so it goes to the Trace team.', '✓ Solicitud enviada. Es una demostración: llega al equipo de Trace.'));
        });
      });
      box.appendChild(f); end(); f.elements.name.focus();
    }

    function send(text) {
      text = String(text || '').trim(); if (!text || busy) return;
      history.push({ role: 'user', text: text }); add('me', text); answer();
    }
    function answer() {
      busy = true; chips([]);
      var wait = add('bot', ''); wait.innerHTML = '<span class="tc-t" aria-label="Typing"><i></i><i></i><i></i></span>';
      ask({ site: cfg.site, page: page(), lang: cfg.lang ? lang() : undefined, messages: history, context: cfg.context && cfg.context(history) }).then(function (d) {
        busy = false;
        if (!d) {
          wait.textContent = say('I couldn’t reach the assistant just now. Try again in a moment.', 'No pude conectar con el asistente. Intente de nuevo en un momento.');
          var row = document.createElement('div'); row.className = 'tc-a';
          row.innerHTML = '<button type="button" class="main">' + say('Try again', 'Intentar de nuevo') + '</button>';
          row.firstChild.addEventListener('click', function () { if (busy) return; row.remove(); wait.remove(); answer(); });
          box.appendChild(row); end(); return;
        }
        lastLang = d.lang; wait.textContent = d.reply; history.push({ role: 'assistant', text: d.reply });
        var keys = d.actions || []; if (d.urgent && cfg.actions.call && keys.indexOf('call') < 0) keys = ['call'].concat(keys).slice(0, 3);
        actions(keys); chips(d.chips); if (report) report(history);
      });
    }

    function open(e) {
      opener = (e && e.currentTarget && e.currentTarget.focus) ? e.currentTarget : document.activeElement;
      el.hidden = false; if (fab) fab.hidden = true; document.body.classList.add('tc-on');
      if (!box.children.length) { add('bot', T(cfg.greeting)); chips(T(cfg.chips)); }
      input.focus();
    }
    function close() { el.hidden = true; if (fab) fab.hidden = false; document.body.classList.remove('tc-on'); if (opener && opener.isConnected) opener.focus(); }
    q('.tc-x').addEventListener('click', close);
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    quick.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) send(b.textContent); });
    q('.tc-f').addEventListener('submit', function (e) { e.preventDefault(); if (busy) return; var v = input.value; input.value = ''; send(v); });
    return { open: open, close: close, send: send };
  }

  window.traceChat = { ask: ask, mount: mount, reporter: reporter };
})();
