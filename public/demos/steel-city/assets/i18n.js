/* Steel City Bail: English / Spanish switch. Load in <head>, after i18n-es.js.

   The page is written in English. In Spanish, every text node and the
   placeholder / aria-label / alt / title attributes are swapped by exact
   (whitespace-normalised) match against SC_ES.dict, both for the static HTML
   as the parser inserts it and for everything site.js renders later (a
   MutationObserver). Strings that mix in numbers, names or dates are built in
   site.js with SC_I18N.tr(en, es). Keys starting with "@" apply to attributes
   only; text directly inside an element with data-i18n="key" uses dict[key]
   (for words like "Type" that need different Spanish in different places).

   Language: ?lang=es|en (saved), else the saved choice, else the browser's. */
(() => {
'use strict';
const KEY = 'sc-lang';
let lang = null;
try {
  const q = new URLSearchParams(location.search).get('lang') || (location.hash.match(/[?&]lang=(en|es)\b/) || [])[1];
  if (q === 'es' || q === 'en') localStorage.setItem(KEY, q);
  lang = localStorage.getItem(KEY);
} catch (e) { /* storage blocked: fall through */ }
if (lang !== 'es' && lang !== 'en') lang = /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
document.documentElement.lang = lang;

const ES = lang === 'es';
// Keys and page text compare with curly apostrophes folded to straight ones.
const norm = (s) => String(s).replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const dict = {};
if (ES && window.SC_ES) for (const [k, v] of Object.entries(SC_ES.dict)) dict[k.startsWith('@') ? '@' + norm(k.slice(1)) : norm(k)] = v;
const has = (k) => Object.prototype.hasOwnProperty.call(dict, k);
const t = (s) => { if (!ES || s == null) return s; const k = norm(s); return has(k) ? dict[k] : s; };
const tr = (en, es) => (ES ? es : en);
window.SC_I18N = { lang, t, tr, data: (ES && window.SC_ES && SC_ES.data) || {} };

/* Switch: reload on the same page so every widget renders in the new language. */
function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch (e) {}
  const u = new URL(location.href);
  u.searchParams.delete('lang');
  u.hash = u.hash.replace(/([?&])lang=(en|es)&?/, '$1').replace(/[?&]$/, '');
  history.replaceState(history.state, '', u.href);
  location.reload();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  e.preventDefault();
  if (b.dataset.lang !== lang) setLang(b.dataset.lang);
});
const syncSwitch = () => document.querySelectorAll('[data-lang]').forEach((b) => {
  if (b.closest('.lang-sw')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  else b.hidden = b.dataset.lang === lang; // drawer: offer only the other language
});

/* Forms sent to the team say which language the visitor used. */
addEventListener('DOMContentLoaded', () => {
  syncSwitch();
  const d = window.traceDemo;
  if (ES && d && d.notify && !d.notify._i18n) {
    const n = d.notify;
    d.notify = function (kind, fields, sample) { return n.call(this, kind, Object.assign({}, fields, { Language: 'Spanish' }), sample); };
    d.notify._i18n = true;
  }
});
if (!ES) return;

const done = new WeakSet();
const SKIP = 'script,style,textarea,[data-no-i18n]';
const ATTRS = ['placeholder', 'aria-label', 'alt', 'title'];
function txText(n) {
  if (done.has(n)) return;
  const p = n.parentElement;
  if (!p || p.closest(SKIP)) return;
  const v = n.nodeValue, k = p.dataset.i18n || norm(v);
  if (!norm(v) || !has(k)) return;
  done.add(n);
  n.nodeValue = v.match(/^\s*/)[0] + dict[k] + v.match(/\s*$/)[0];
}
function txAttrs(el) {
  if (el.closest('[data-no-i18n]')) return; // a textarea's own text is user input, its placeholder is not
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const k = norm(v), val = has('@' + k) ? dict['@' + k] : has(k) ? dict[k] : null;
    if (val != null && val !== v) el.setAttribute(a, val);
  }
  if (el.tagName === 'META' && el.name === 'description' && has(norm(el.content))) el.content = dict[norm(el.content)];
}
function tx(node) {
  if (node.nodeType === 3) { txText(node); return; }
  if (node.nodeType !== 1) return;
  txAttrs(node);
  for (const el of node.querySelectorAll('[placeholder],[aria-label],[alt],[title],meta')) txAttrs(el);
  const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) txText(n);
}
// Translate as the parser inserts the page, then whatever site.js renders.
new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach(tx); })
  .observe(document.documentElement, { childList: true, subtree: true });
tx(document.documentElement);
})();
