// Timbrescope · talen. De code is in het Nederlands geschreven; de Nederlandse zin is de sleutel.
// lang/xx.js vult I18N.xx = { 'Nederlandse zin': 'vertaling' }. Ontbreekt een vertaling, dan Engels, dan Nederlands.
const LANGS = { en: 'English', nl: 'Nederlands', de: 'Deutsch', fr: 'Français', es: 'Español', ja: '日本語', pt: 'Português' };
const I18N = {};
const LANG = (() => {
  try { const s = localStorage.getItem('ss-lang'); if (s && LANGS[s]) return s; } catch (e) {}
  for (const l of navigator.languages || [navigator.language || 'en']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
  return 'en';
})();
const DEC = LANG === 'en' || LANG === 'ja' ? '.' : ','; // decimaalteken
document.documentElement.lang = LANG;
if (LANG !== 'nl') { document.write('<script src="lang/en.js?v=48"><\/script>'); if (LANG !== 'en') document.write('<script src="lang/' + LANG + '.js?v=48"><\/script>'); }
function tx(key, vars) {
  let s = LANG === 'nl' ? key : (I18N[LANG] && I18N[LANG][key]) || (I18N.en && I18N.en[key]) || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}
// vaste teksten in de pagina vertalen (één keer bij het starten)
function i18nDom(root) {
  if (LANG === 'nl') return;
  const tr = (k) => { const v = tx(k); return v !== k ? v : null; };
  const INL = /^(B|EM|I|BR|STRONG|SPAN|KBD)$/;
  const walk = (el) => {
    if (/^(SCRIPT|STYLE|SVG|CANVAS|TEXTAREA|svg)$/.test(el.tagName)) return;
    for (const a of ['aria-label', 'placeholder', 'title', 'alt']) { const v = el.getAttribute && el.getAttribute(a); if (v) { const n = tr(v.trim()); if (n) el.setAttribute(a, n); } }
    const kids = [...el.children];
    if (kids.length && kids.every((k) => INL.test(k.tagName) && !k.id && !k.children.length) && el.textContent.trim()) { // zin met opmaak
      const n = tr(el.innerHTML.trim().replace(/\s+/g, ' ')); if (n) { el.innerHTML = n; return; }
    }
    for (const n of el.childNodes) {
      if (n.nodeType === 3) { const s = n.nodeValue.trim(); if (s) { const v = tr(s.replace(/\s+/g, ' ')); if (v) n.nodeValue = n.nodeValue.replace(s, v); } }
      else if (n.nodeType === 1) walk(n);
    }
  };
  walk(root);
}
