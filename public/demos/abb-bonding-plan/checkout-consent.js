/*
 * The step between a plan's "Start with …" button and Stripe on this proposal
 * page: the plan's commitment, refund and ownership terms, and two unticked
 * boxes (recurring-payment authorization; Terms of Service and Privacy Policy)
 * that must both be ticked before the checkout link opens.
 *
 * Same wording as the site's checkout step (content/site.en.json →
 * pricing.checkoutConsent, Terms of Service v2026-12). Change both together.
 */
(function () {
  var VERSION = '2026-12';
  var MIN_MONTHS = 4;
  var YEARLY_MONTHS = 10;
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var esc = function (t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var TERMS = {
    m: {
      label: 'Monthly',
      price: function (p) { return usd(p) + '/mo, billed monthly in advance'; },
      commitment: function (p) {
        return '4-month minimum commitment from your first payment — at least ' + usd(p * MIN_MONTHS) +
          ' in total. After month four the plan renews monthly until you cancel.';
      },
      refund: 'Cancel before your next billing date to stop future renewals; service continues to the end of the paid month. Cancelling in the first four months does not remove the remaining payments of the minimum. No refund for part of a paid month.',
      authorize: function (p) {
        return 'I authorize Trace Studio Tech LLC to charge my payment method ' + usd(p) +
          ' every month until I cancel, and I understand the 4-month minimum commitment applies if I cancel early.';
      },
    },
    y: {
      label: 'Yearly',
      price: function (p) { return usd(p * YEARLY_MONTHS) + ' a year, billed annually in advance'; },
      commitment: function () { return 'A fixed 12-month commitment. You are buying twelve months of service, not prepaid monthly credit.'; },
      refund: 'Annual payments are non-refundable and not prorated if you cancel early. Turn off renewal any time before the renewal date and service continues to the end of the paid year. We email you about 30 days before each renewal.',
      authorize: function (p) {
        return 'I authorize Trace Studio Tech LLC to charge my payment method ' + usd(p * YEARLY_MONTHS) +
          ' for each 12-month term until I cancel, and I understand annual payments are non-refundable if I cancel early.';
      },
    },
  };
  var OWNERSHIP = 'The website is owned by Trace Studio Tech LLC and licensed to you while you subscribe; its code and design are not transferred to you. Your domain, branding, content, Google Business Profile and customer data stay yours.';
  var LAW = 'None of this limits refunds required by law or rights in an agreement you have signed with us.';

  var css = [
    '.tc-dlg{border:0;padding:0;border-radius:18px;max-width:min(560px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;background:var(--paper,#fbf8f1);color:var(--ink,#17140e);font:400 15px/1.5 var(--sans,system-ui,sans-serif)}',
    '.tc-dlg::backdrop{background:rgba(11,10,8,.66)}',
    '.tc-in{padding:28px;display:flex;flex-direction:column;gap:18px}',
    '.tc-hd{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}',
    '.tc-hd h2{margin:0;font:700 22px/1.2 var(--sans,system-ui,sans-serif)}',
    '.tc-hd p{margin:6px 0 0;color:var(--muted-d,#5d5547);font-size:14px}',
    '.tc-x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:var(--muted-d,#5d5547);padding:2px 6px}',
    '.tc-dl{margin:0;border:1px solid rgba(23,20,14,.14);border-radius:12px;padding:14px 16px;background:#fff}',
    '.tc-dl div{padding:10px 0;border-top:1px solid rgba(23,20,14,.1)}.tc-dl div:first-child{border-top:0;padding-top:0}.tc-dl div:last-child{padding-bottom:0}',
    '.tc-dl dt{font:500 11px/1.4 var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--muted-d,#5d5547)}',
    '.tc-dl dd{margin:2px 0 0;font-size:14px}',
    '.tc-law{margin:0;font-size:13px;color:var(--muted-d,#5d5547)}',
    '.tc-ck{display:flex;gap:12px;align-items:flex-start;font-size:14px;cursor:pointer}',
    '.tc-ck input{width:18px;height:18px;margin-top:2px;flex:none;accent-color:var(--gold-lo,#8b6a25)}',
    '.tc-ck a{color:inherit;font-weight:700}',
    '.tc-ft{display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;align-items:center}',
    '.tc-ft .btn[aria-disabled="true"]{opacity:.4;pointer-events:none}',
    '.tc-hint{margin:0;text-align:right;font-size:13px;color:var(--muted-d,#5d5547)}',
  ].join('');

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function ref(mode) {
    var rand = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    return 'tos-' + VERSION + '_' + (mode === 'y' ? 'yearly' : 'monthly') + '_' + rand;
  }

  function open(plan, mode, href) {
    var price = +plan.dataset.price;
    var name = (plan.querySelector('h3') || {}).textContent || 'Plan';
    var t = TERMS[mode];
    var id = ref(mode);
    var url;
    try { url = new URL(href); url.searchParams.set('client_reference_id', id); url = url.toString(); } catch { url = href; }

    var d = document.createElement('dialog');
    d.className = 'tc-dlg';
    d.setAttribute('aria-labelledby', 'tc-title');
    d.innerHTML =
      '<div class="tc-in">' +
        '<div class="tc-hd"><div><h2 id="tc-title">Before you check out</h2><p>Here is exactly what you are agreeing to. Stripe takes the payment on the next page.</p></div>' +
        '<button type="button" class="tc-x" data-close aria-label="Close">&times;</button></div>' +
        '<dl class="tc-dl">' +
          '<div><dt>Plan</dt><dd><b>' + esc(name) + ' · ' + t.label + '</b></dd></div>' +
          '<div><dt>Price</dt><dd>' + esc(t.price(price)) + '</dd></div>' +
          '<div><dt>Commitment</dt><dd>' + esc(t.commitment(price)) + '</dd></div>' +
          '<div><dt>Cancelling and refunds</dt><dd>' + esc(t.refund) + '</dd></div>' +
          '<div><dt>Ownership</dt><dd>' + esc(OWNERSHIP) + '</dd></div>' +
        '</dl>' +
        '<p class="tc-law">' + esc(LAW) + '</p>' +
        '<label class="tc-ck"><input type="checkbox" required data-box> <span>' + esc(t.authorize(price)) + '</span></label>' +
        '<label class="tc-ck"><input type="checkbox" required data-box> <span>I have read and agree to the <a href="/terms" target="_blank" rel="noopener">Terms of Service</a> (version ' + VERSION + ') and the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>' +
        '<div class="tc-ft"><button type="button" class="btn btn-ghost-d" data-close>Not now</button>' +
        '<a class="btn btn-dark" data-go target="_blank" rel="noopener" aria-disabled="true" tabindex="-1">Continue to secure checkout</a></div>' +
        '<p class="tc-hint" data-hint>Tick both boxes to continue.</p>' +
      '</div>';
    document.body.appendChild(d);

    var go = d.querySelector('[data-go]');
    var hint = d.querySelector('[data-hint]');
    var boxes = d.querySelectorAll('[data-box]');
    function sync() {
      var ok = Array.prototype.every.call(boxes, function (b) { return b.checked; });
      if (ok) { go.href = url; go.removeAttribute('aria-disabled'); go.removeAttribute('tabindex'); hint.hidden = true; }
      else { go.removeAttribute('href'); go.setAttribute('aria-disabled', 'true'); go.setAttribute('tabindex', '-1'); hint.hidden = false; }
    }
    Array.prototype.forEach.call(boxes, function (b) { b.addEventListener('change', sync); });
    go.addEventListener('click', function (e) {
      if (!go.getAttribute('href')) { e.preventDefault(); return; }
      try {
        if (window.traceTrack) window.traceTrack('checkout_consent', {
          plan: name.toLowerCase(), billing: mode === 'y' ? 'yearly' : 'monthly', terms: VERSION, ref: id,
        });
      } catch { /* tracking must never block checkout */ }
      var vid;
      try { vid = localStorage.getItem('trace_vid') || undefined; } catch { /* storage blocked */ }
      try {
        fetch('/api/checkout-consent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            ref: id,
            termsVersion: VERSION,
            plan: name.toLowerCase(),
            billing: mode === 'y' ? 'yearly' : 'monthly',
            shown: {
              plan: name + ' · ' + t.label,
              price: t.price(price),
              commitment: t.commitment(price),
              refund: t.refund,
              ownership: OWNERSHIP,
            },
            authorization: t.authorize(price),
            agreement: 'I have read and agree to the Terms of Service (version ' + VERSION + ') and the Privacy Policy.',
            href: href,
            page: location.pathname,
            vid: vid,
          }),
        }).catch(function () {});
      } catch { /* the record must never block checkout */ }
      d.close();
    });
    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    d.showModal();
  }

  // Capture phase, so the plan button never opens Stripe directly.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.plan .buy');
    if (!a) return;
    e.preventDefault();
    var plan = a.closest('.plan');
    var pressed = document.querySelector('.bill button[aria-pressed="true"]');
    var mode = pressed && pressed.dataset.b === 'm' ? 'm' : 'y';
    open(plan, mode, mode === 'y' ? plan.dataset.y : plan.dataset.m);
  }, true);
})();
