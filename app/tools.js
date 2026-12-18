// Timbrescope · terugkijken na Stilzetten, beeld bewaren, tikken om te lezen, knijpen om te zoomen
// Raakt de meters niet: terugkijken rekent op een kopie van de laatste 30 sec (de ring van 'Bewaar 30 sec').
'use strict';
const SC = { buf: null, sr: 0, back: 0, raf: 0 }; // back = seconden terug vanaf het moment van stilzetten
const fmtS = (s) => s.toFixed(1).replace('.', DEC);

// ---------- terugkijken ----------
function freezeOn() {
  if (!ctx || !ringLen) return;
  const n = ring.reduce((a, c) => a + c.length, 0), b = new Float32Array(n); let o = 0;
  for (const c of ring) { b.set(c, o); o += c.length; }
  SC.buf = b; SC.sr = ctx.sampleRate; SC.back = 0;
  $('scrub').hidden = false; drawScrubBar(); scrubLines();
}
function freezeOff() { $('scrub').hidden = true; SC.spec = null; SC.buf = null; SC.back = 0; document.querySelectorAll('.scrubline').forEach((e) => e.remove()); }
function drawScrubBar() {
  const { g, w, h, dpr } = prep($('cScrub')), b = SC.buf; if (!b) return;
  const cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue('--acc').trim(), mute = cs.getPropertyValue('--mute').trim(), acc2 = cs.getPropertyValue('--acc2').trim();
  const dur = b.length / SC.sr, step = b.length / w; let pk = 1e-3; for (let i = 0; i < b.length; i += 16) pk = Math.max(pk, Math.abs(b[i]));
  const cx = w - (SC.back / dur) * w;
  for (let c = 0; c < w; c++) { let m = 0; for (let i = Math.floor(c * step); i < (c + 1) * step; i += 8) m = Math.max(m, Math.abs(b[i])); const hh = Math.max(dpr, (m / pk) * (h / 2 - 2 * dpr)); g.fillStyle = c <= cx ? acc : mute; g.globalAlpha = c <= cx ? 0.85 : 0.4; g.fillRect(c, h / 2 - hh, 1, hh * 2); }
  g.globalAlpha = 1; g.fillStyle = acc2; g.fillRect(cx - 1.5 * dpr, 0, 3 * dpr, h);
  $('scrubAt').textContent = SC.back < 0.05 ? tx('nu') : '−' + fmtS(SC.back) + ' s';
}
function sliceAt(n) { // n samples die eindigen op het gekozen moment
  const b = SC.buf, end = Math.max(n, Math.round(b.length - SC.back * SC.sr)), out = new Float32Array(n);
  out.set(b.subarray(Math.max(0, end - n), end), Math.max(0, n - end)); return out;
}
function scrubDraw() {
  if (!SC.buf) return;
  drawScrubBar(); scrubLines();
  if (!vis('wave') && !vis('spec')) return;
  const td = sliceAt(tdW.length), sr = SC.sr;
  const f0 = pitch(td, sr, 30, 1000, td.length - 2048, 2048);
  if (vis('wave')) { // golf + historie op dat moment
    const lines = S.hist ? STACK : 1, iv = S.hist ? S.hist / STACK : 0, n = waveWindow(f0), hist = [], keep = SC.back;
    let norm = 0;
    for (let k = 0; hist.length < lines && k < lines * 3; k++) { // stille stukken overslaan, net als live
      SC.back = keep + k * iv; if (SC.back * sr > SC.buf.length - td.length) break;
      const b = sliceAt(td.length), st = triggerEnd(b, n);
      let pk = 0; for (let i = st; i < st + n; i++) pk = Math.max(pk, Math.abs(b[i]));
      if (pk < 0.03) { if (!k) break; continue; }
      if (!norm) norm = S.scale === 'echt' ? 1 : Math.max(pk, 0.02);
      hist.push(snapshot(b, st, n, norm));
    }
    SC.back = keep;
    drawStack($('cWave'), hist, lines, abSel() ? abSel().wave : null);
    $('noteSmall').textContent = f0 ? noteOf(f0).name + SEP + fmtHz(f0) : '–';
  }
  if (vis('spec')) { // spectrum op dat moment (zelfde venster als de beeld-meter: 4096)
    const N = an.fftSize, win = new Float32Array(N), re = new Float64Array(N), im = new Float64Array(N), out = new Float32Array(N / 2);
    for (let i = 0; i < N; i++) win[i] = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N);
    specAt(td, td.length - N / 2, N, win, re, im, out);
    SC.spec = out; const keepV = specView.slice(), keepP = specPeak; specPeak = null; specView.set(out);
    drawSpec(null, abSel() ? abSel().spec : null);
    specView.set(keepV); specPeak = keepP;
  }
}
function scrubLines() { // tijdlijn-beelden: een streep op het gekozen moment
  document.querySelectorAll('.scrubline').forEach((e) => e.remove());
  if (!SC.buf || SC.back < 0.05) return;
  const put = (key, cv, x) => { const p = document.querySelector('.panel[data-p=' + key + ']'); if (!p || p.hidden) return; const r = cv.getBoundingClientRect(), pr = p.getBoundingClientRect(); if (x < 0) return; const l = document.createElement('div'); l.className = 'scrubline'; Object.assign(l.style, { left: r.left - pr.left + r.width - x + 'px', top: r.top - pr.top + 'px', height: r.height + 'px' }); p.appendChild(l); };
  put('sgram', $('cSgram'), SC.back * 60); // spectrogram loopt 60 px per seconde
  put('ptrack', $('cTrack'), (SC.back * 1000 / VIEW_MS) * $('cTrack').clientWidth);
}
function scrubFrom(e) {
  const r = $('cScrub').getBoundingClientRect(), dur = SC.buf.length / SC.sr;
  SC.back = Math.max(0, Math.min(dur - 0.2, ((r.right - e.clientX) / r.width) * dur));
  cancelAnimationFrame(SC.raf); SC.raf = requestAnimationFrame(scrubDraw);
}

// ---------- beeld bewaren (PNG van wat je ziet) ----------
function saveImage() {
  const st = $('stage'), sr = st.getBoundingClientRect(), k = 2, pad = 24, head = 70;
  const cv = document.createElement('canvas'); cv.width = (sr.width + pad * 2) * k; cv.height = (sr.height + pad * 2 + head) * k;
  const g = cv.getContext('2d'), cs = getComputedStyle(document.documentElement);
  g.scale(k, k); g.fillStyle = cs.getPropertyValue('--bg2').trim() || '#121417'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = cs.getPropertyValue('--ink').trim(); g.font = "700 22px ui-monospace, Menlo, monospace"; g.textBaseline = 'top';
  g.fillText('Timbrescope', pad, pad);
  g.fillStyle = cs.getPropertyValue('--mute').trim(); g.font = '600 13px system-ui, -apple-system, sans-serif';
  const when = new Date().toLocaleString(LANG, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  g.fillText([{ synth: 'Synth', beat: 'Beat', ab: 'A/B' }[view], $('devName').textContent, when, SC.back >= 0.05 ? '−' + fmtS(SC.back) + ' s' : ''].filter(Boolean).join('   '), pad, pad + 30);
  st.querySelectorAll('.panel:not([hidden])').forEach((p) => {
    const r = p.getBoundingClientRect(), x = r.left - sr.left + pad, y = r.top - sr.top + pad + head;
    g.fillStyle = cs.getPropertyValue('--dlg').trim(); g.beginPath(); g.roundRect ? g.roundRect(x, y, r.width, r.height, 18) : g.rect(x, y, r.width, r.height); g.fill();
    const lab = p.querySelector('.lab'); g.fillStyle = cs.getPropertyValue('--mute').trim(); g.font = '600 12px system-ui, -apple-system, sans-serif';
    g.fillText(lab.firstElementChild.textContent + (p.querySelector('.lab .r > span') ? '  ' + p.querySelector('.lab .r > span').textContent : ''), x + 12, y + 10, r.width - 24);
    p.querySelectorAll('canvas').forEach((c) => { const q = c.getBoundingClientRect(); if (q.width && q.height && c.width) g.drawImage(c, q.left - sr.left + pad, q.top - sr.top + pad + head, q.width, q.height); });
  });
  cv.toBlob((b) => b && shareFiles([new File([b], 'timbrescope-image-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.png', { type: 'image/png' })]), 'image/png');
}

// ---------- tikken om te lezen ----------
let readT = 0;
function readout(p, x, y, text) {
  let el = p.querySelector('.readout'), ln = p.querySelector('.readline');
  if (!el) { el = document.createElement('div'); el.className = 'readout'; el.setAttribute('role', 'status'); p.appendChild(el); ln = document.createElement('div'); ln.className = 'readline'; p.appendChild(ln); }
  document.querySelectorAll('.readout,.readline').forEach((o) => { if (o.parentNode !== p) o.hidden = true; });
  el.textContent = text; el.hidden = false; ln.hidden = x == null;
  const pr = p.getBoundingClientRect(), cv = p.querySelector('canvas').getBoundingClientRect();
  if (x != null) Object.assign(ln.style, { left: x - pr.left + 'px', top: cv.top - pr.top + 'px', height: cv.height + 'px' });
  el.style.left = Math.max(8, Math.min(pr.width - el.offsetWidth - 8, (x == null ? pr.width / 2 : x - pr.left) - el.offsetWidth / 2)) + 'px';
  el.style.top = Math.max(30, (y == null ? cv.top + 8 : y) - pr.top - 44) + 'px';
  clearTimeout(readT); readT = setTimeout(() => { el.hidden = true; ln.hidden = true; }, 3000);
}
const noteTxt = (f) => { const n = noteOf(f); return n.name + (Math.abs(n.cents) >= 5 ? ' ' + (n.cents > 0 ? '+' : '−') + Math.abs(n.cents) + ' ct' : ''); };
function onRead(e, key, cv) {
  const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, p = cv.closest('.panel');
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
  if (key === 'spec') {
    const f = fAt(fx), bw = ctx.sampleRate / an.fftSize, db = binsMax(frozen && SC.spec && SC.back >= 0.05 ? SC.spec : specView, bw, f * 0.97, f * 1.03);
    readout(p, e.clientX, e.clientY, fmtHz(f) + SEP + noteTxt(f) + SEP + (db < -95 ? tx('stil') : '−' + Math.abs(Math.round(db)) + ' dB'));
  } else if (key === 'sgram') {
    const f = fAt(1 - fy), ago = (r.width - (e.clientX - r.left)) / 60;
    readout(p, e.clientX, e.clientY, fmtHz(f) + SEP + noteTxt(f) + SEP + tx('{s} s geleden', { s: fmtS(ago) }));
  } else if (key === 'ptrack') {
    const now = frozenAt || performance.now(), t = now - (1 - fx) * VIEW_MS;
    const near = track.filter((q) => q.m != null && Math.abs(q.t - t) < 120).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    readout(p, e.clientX, e.clientY, (near ? nn(Math.round(near.m)) : tx('geen noot')) + ' · ' + tx('{s} s geleden', { s: fmtS((now - t) / 1000) }));
  } else if (key === 'wave') {
    const f0 = smooth.f0; readout(p, e.clientX, e.clientY, f0 ? tx('1 golf') + ' = ' + (1000 / f0).toFixed(2).replace('.', DEC) + ' ms · ' + fmtHz(f0) + ' · ' + noteTxt(f0) : tx('geen vaste toon'));
  }
}
let frozenAt = 0;

// ---------- knijpen om te zoomen ----------
const ZOOMS = [1, 3, 8];
function zoomStep(key, dir, p) { // dir +1 = inzoomen
  if (key === 'wave') { const i = Math.max(0, Math.min(2, ZOOMS.indexOf(+S.zoom) - dir)); S.zoom = ZOOMS[i]; waveHist.length = 0; readout(p, null, null, 'Zoom: ' + S.zoom + ' ' + tx(S.zoom === 1 ? 'golf' : 'golven')); }
  else { S.range = dir > 0 ? 'bas' : 'vol'; sgramReset = true; specPeak = null; readout(p, null, null, S.range === 'bas' ? tx('Zoom: bas (30 Hz – 2 kHz)') : tx('Zoom: alles (30 Hz – 16 kHz)')); }
  save(); if (frozen) scrubDraw();
}
function setupGestures(key, cv) {
  const pts = new Map(); let d0 = 0, done = false;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { d0 = dist(); done = false; } });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && d0 && !done) { const s = dist() / d0; if (s > 1.25 || s < 0.8) { zoomStep(key, s > 1 ? 1 : -1, cv.closest('.panel')); done = true; } }
  });
  const up = (e) => {
    const was = pts.size; pts.delete(e.pointerId);
    if (e.type === 'pointerup' && was === 1 && !d0) { const p = cv.closest('.panel'); if (p.classList.contains('big') || p.classList.contains('focus') || S.layout === 'list') onRead(e, key, cv); }
    if (!pts.size) d0 = 0;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoomStep(key, e.deltaY < 0 ? 1 : -1, cv.closest('.panel')); }, { passive: false }); // trackpad-knijpen
  cv.style.touchAction = 'pan-y';
}
[['wave', 'cWave'], ['spec', 'cSpec'], ['sgram', 'cSgram'], ['ptrack', 'cTrack']].forEach(([k, id]) => setupGestures(k, $(id)));

$('freeze').addEventListener('click', () => { document.body.classList.toggle('frozen', frozen); if (frozen) { frozenAt = performance.now(); freezeOn(); } else { frozenAt = 0; freezeOff(); } });
$('cScrub').addEventListener('pointerdown', (e) => { $('cScrub').setPointerCapture(e.pointerId); scrubFrom(e); });
$('cScrub').addEventListener('pointermove', (e) => { if (e.buttons) scrubFrom(e); });
$('scrubSave').onclick = saveImage;
addEventListener('resize', () => { if (SC.buf) requestAnimationFrame(scrubDraw); });

// ---------- tipregel: één korte tip, alleen als de meting zeker is ----------
const TIP = { at: 0, key: '', pick: 0, notes: [] };
function tipText(now) {
  if (now - clipAt < 2500) return ['bad', tx('Clipping: zet je toestel zachter')]; // echt afgekapt: direct en rood
  if (isFinite(peakHold) && peakHold > -1) return ['act', tx('Bijna 0 dB: iets zachter geeft ruimte')];
  if (view === 'synth') {
    const n = lastF0 && smooth.f0 ? noteOf(smooth.f0) : null;
    TIP.notes.push(n ? { t: now, name: n.name, c: n.cents } : { t: now }); while (TIP.notes.length > 6) TIP.notes.shift();
    const ok = n && TIP.notes.length === 6 && TIP.notes.every((x) => x.name && x.name === n.name);
    if (!ok) return ['', tx('Houd één noot vast voor een stemcheck')];
    const cs = TIP.notes.map((x) => x.c), spread = Math.max(...cs) - Math.min(...cs);
    if (spread > 12) return ['', tx('{n} beweegt: houd de toon stil', { n: n.name })];
    const c = Math.round(cs.reduce((a, b) => a + b, 0) / cs.length);
    if (Math.abs(c) < 10) return ['ok', tx('{n} zuiver gestemd', { n: n.name })];
    return ['act', tx(c > 0 ? '{n} {c} cent te hoog: Tune iets omlaag' : '{n} {c} cent te laag: Tune iets omhoog', { n: n.name, c: Math.abs(c) })];
  }
  if (view === 'beat') {
    const tips = [], k = kickNote(), sw = swingNow(now);
    const kSpread = kickHzList.length >= 3 ? Math.max(...kickHzList) / Math.min(...kickHzList) : 1;
    if (kSpread >= 1.03) { if (!TIP.kickWobble) TIP.kickWobble = now; } else TIP.kickWobble = 0;
    if (TIP.kickWobble && now - TIP.kickWobble > 4000) return ['act', tx('Kick-toon wisselt: zet de bas even stil (SHIFT + BASS)')]; // meestal speelt de bas door de kick heen
    if (k && kickHzList.length >= 3 && kSpread < 1.03) {
      const m = kickRel(k, now);
      if (m.none) tips.push([Math.abs(k.cents) <= 15 ? 'ok' : 'act', tx('Kick op {k}, speel je bas in Synth', { k: k.name })]);
      else if (m.d === 0 || m.d === 7) tips.push(['ok', tx('Kick {k} past bij je bas', { k: k.name })]);
      else { const d = Math.abs(m.d), up = m.d < 0; tips.push(['act', tx(d === 1 ? (up ? 'Kick 1 halve toon te laag: Tune omhoog' : 'Kick 1 halve toon te hoog: Tune omlaag') : (up ? 'Kick {d} halve tonen te laag: Tune omhoog' : 'Kick {d} halve tonen te hoog: Tune omlaag'), { d })]); }
    }
    if (sw) {
      const p = Math.round(sw);
      tips.push(['ok', tx(p < 53 ? 'Recht ({p}%): Shuffle hoger voor groove' : p < 57 ? '{p}% swing: licht swingend' : p < 64 ? '{p}% swing: garage-gevoel' : '{p}% swing: bijna triool', { p })]);
    }
    if (!tips.length) return ['', tx('Speel kick en hats op de 16e voor tips')];
    return tips[Math.floor(now / 6000) % tips.length]; // twee tips: om de 6 sec wisselen
  }
  return null;
}
setInterval(() => {
  const el = $('tip'); if (!el) return;
  const live = document.body.classList.contains('live') && view !== 'ab';
  el.hidden = !live; if (!live || frozen) return;
  const big = document.querySelector('.stage .panel.big:not([hidden])');
  if (big && el.parentElement !== big) { const h = big.querySelector('.hint.explain'); big.insertBefore(el, h || null); }
  const now = performance.now(), t = tipText(now); if (!t) return;
  const key = t.join('|');
  if (key === TIP.key) return;
  if (t[0] !== 'bad' && now - TIP.at < 2500) return; // rustig: hooguit elke 2,5 sec een nieuwe tip
  TIP.key = key; TIP.at = now; el.className = 'tipline ' + t[0]; el.innerHTML = '<span></span>'; el.firstChild.textContent = t[1];
}, 250);

// ---------- Jam-stand (intern: groot) ----------
function grootApply() {
  const live = document.body.classList.contains('live'), can = live && view !== 'ab' && S.layout !== 'list';
  const on = can && !!S.groot;
  if (document.body.classList.contains('groot') !== on) document.body.classList.toggle('groot', on);
  const br = $('bigread'), gb = $('groot'), pr = String(!!S.groot), cl = 'bigread ' + view;
  if (br.hidden !== !on) br.hidden = !on; const keep = live && S.layout !== 'list'; if (gb.hidden !== !keep) gb.hidden = !keep; gb.classList.toggle('held', keep && !can); gb.tabIndex = can ? 0 : -1; if (can) gb.removeAttribute('aria-hidden'); else gb.setAttribute('aria-hidden', 'true');
  if (gb.getAttribute('aria-pressed') !== pr) gb.setAttribute('aria-pressed', pr); if (br.className !== cl) br.className = cl;
}
$('groot').onclick = () => { S.groot = !S.groot; save(); grootApply(); };
const BR = { at: 0 };
function brSet(el, txt, cls) { if (el.textContent !== txt) el.textContent = txt; const c = cls || ''; if (el.className !== c) el.className = c; }
function brDot(c) { const d = $('brDot'); if (c == null) { d.hidden = true; return; } d.hidden = false; d.style.left = 50 + (Math.max(-50, Math.min(50, c)) / 50) * 50 + '%'; d.style.background = Math.abs(c) < 10 ? 'var(--acc2)' : 'var(--acc)'; }
setInterval(() => {
  grootApply(); if ($('bigread').hidden || frozen) return;
  const now = performance.now(), cs = (c) => (c > 0 ? '+' : c < 0 ? '−' : '±') + Math.abs(c) + ' ct';
  if (view === 'synth') {
    if (lastF0 && smooth.f0) { BR.at = now; const n = noteOf(smooth.f0), k = Math.abs(n.cents) < 10 ? 'ok' : 'act';
      brSet($('brV1'), n.name); brSet($('brC1'), cs(n.cents), k); brDot(n.cents); }
    else if (now - BR.at > 1500) { brSet($('brV1'), '–', 'off'); brSet($('brC1'), ''); brDot(null); }
  } else if (view === 'beat') {
    const k = kickNote(), sw = swingNow(now);
    if (k) { brSet($('brV1'), k.name, Math.abs(k.cents) <= 10 ? 'ok' : 'act'); brDot(k.cents); } else { brSet($('brV1'), '–', 'off'); brDot(null); }
    brSet($('brV2'), sw ? Math.round(sw) + '%' : '–', sw ? '' : 'off');
    if ($('brL1').textContent !== 'Kick') $('brL1').textContent = 'Kick';
  }
}, 120);

// eenmalige hint voor wie de tour niet zag: na een minuut spelen met een echte ingang
const JH = { since: 0 };
setInterval(() => {
  const h = $('jamHint'), b = $('groot');
  if (!h.hidden) return;
  if (localStorage.getItem('ss-jamhint') || S.groot || b.hidden || b.classList.contains('held') || demoNodes || !document.body.classList.contains('live')) { JH.since = 0; return; }
  if (!isFinite(peakHold) || peakHold < -50) return; // pas tellen als er geluid is
  if (!JH.since) JH.since = performance.now();
  if (performance.now() - JH.since < 60000) return;
  try { localStorage.setItem('ss-jamhint', '1'); } catch (e) {}
  const r = b.getBoundingClientRect(); h.style.top = r.bottom + 10 + 'px'; h.style.setProperty('--ax', Math.max(10, innerWidth - 12 - r.left - r.width / 2 - 6) + 'px');
  h.hidden = false; const close = () => (h.hidden = true); h.onclick = close; setTimeout(close, 9000);
}, 1000);
$('groot').addEventListener('click', () => { $('jamHint').hidden = true; try { localStorage.setItem('ss-jamhint', '1'); } catch (e) {} });

// ---------- hulp bij geen geluid: microfoon in plaats van USB, of USB zonder signaal ----------
const NS = { quietSince: 0, micShownAt: 0, micClosed: false, usbClosed: false, lastId: null };
const MIC_LABEL = /micro|mikro|マイク|built-in|ingebouwd|integr/i;
function noSigBox() {
  let el = $('nosig');
  if (!el) { el = document.createElement('div'); el.id = 'nosig'; el.className = 'nosig'; el.hidden = true; el.onclick = () => { if (el.dataset.kind === 'mic') NS.micClosed = true; else NS.usbClosed = true; el.hidden = true; }; document.body.appendChild(el); }
  return el;
}
function noSigFill(el, kind) {
  const key = kind + ((window.devCurrent && devCurrent()) || {}).id;
  if (el.dataset.kind === key) return;
  el.dataset.kind = key;
  const dv = window.devCurrent && devCurrent();
  const items = dv && dv.route === 'usb'
    ? devStepHtml(dv).map((h) => h.replace(/<[^>]+>/g, '')).concat(tx('Volume op je apparaat omhoog en speel iets.'))
    : [tx('Datakabel, geen laadkabel. Geen hub.'), tx('Kies je apparaat op het startscherm voor de juiste stappen.'), tx('Volume op je apparaat omhoog en speel iets.')];
  // iOS geeft geen USB-geluid door aan een app die vanaf het beginscherm draait (getest op iPhone, iOS 27; sinds iOS 26 opent elk icoon standaard als webapp): eerst die tip
  const iosHome = /iP(hone|ad|od)/.test(navigator.userAgent) && (navigator.standalone || matchMedia('(display-mode: standalone)').matches);
  if (iosHome && kind !== 'mic') items.unshift(tx('Vanaf een beginscherm-icoon laat iPhone geen USB-geluid door. Open Timbrescope in Safari of Chrome. Of zet het icoon opnieuw op je beginscherm met "Open als webapp" uit.'));
  const head = kind === 'mic' ? tx('Je toestel gebruikt de microfoon') : tx('Geen geluid via USB');
  const sub = kind === 'mic' ? tx('Synth via USB? Kies hem rechtsboven, of check:') : tx('Check:');
  el.innerHTML = '<b></b><p></p><ul>' + items.map(() => '<li></li>').join('') + '</ul><small></small>';
  el.querySelector('b').textContent = head; el.querySelector('p').textContent = sub;
  el.querySelectorAll('li').forEach((li, i) => { li.textContent = items[i]; });
  const li0 = el.querySelectorAll('li')[iosHome && kind !== 'mic' ? 1 : 0]; // punt met de kabel
  if (li0 && window.affLinks) {
    li0.insertAdjacentHTML('beforeend', ' <span data-aff-box hidden><a data-aff="usb-c-cable" class="afflink" hidden></a> <small class="affmark">(affiliate)</small></span>');
    li0.querySelector('a').textContent = tx('Datakabel nodig?');
    affLinks(el);
  }
  el.querySelector('small').textContent = tx('Tik om te sluiten');
}
setInterval(() => {
  const el = noSigBox(), now = performance.now();
  const live = document.body.classList.contains('live') && view !== 'ab' && !frozen && !document.body.classList.contains('focused');
  const kind = $('dot').className, id = curInput && curInput.id;
  if (id !== NS.lastId) { NS.lastId = id; NS.quietSince = 0; NS.micShownAt = 0; } // andere ingang: opnieuw beoordelen
  const quiet = !isFinite(peakHold) || peakHold < -60;
  NS.quietSince = quiet ? NS.quietSince || now : 0; if (!quiet) NS.usbClosed = false; // weer geluid: volgende stilte mag hij weer helpen
  let show = null;
  if (live && kind === 'usb' && !NS.usbClosed && NS.quietSince && now - NS.quietSince > 8000) show = 'usb';
  else if (live && kind === 'mic' && curInput && MIC_LABEL.test(curInput.label) && !NS.micClosed) {
    if (!NS.micShownAt) NS.micShownAt = now;
    if (now - NS.micShownAt < 12000) show = 'mic';
  }
  if (!show) { if (!el.hidden) el.hidden = true; return; }
  const big = document.querySelector('.stage .panel.big:not([hidden])');
  if (big && el.parentNode !== big) big.appendChild(el);
  noSigFill(el, show); if (el.hidden) el.hidden = false;
}, 500);
