// Timbrescope · bewaren op het toestel (opnames, foto's) en het klankdagboek
// Opnames en foto's staan in IndexedDB. Klanken (A/B) staan in localStorage ('ss-ab'), foto's apart in IndexedDB.
'use strict';
const DB = {
  p: null,
  open() {
    if (!this.p) this.p = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('geen IndexedDB'));
      const r = indexedDB.open('timbrescope', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('recs', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return this.p;
  },
  async run(store, mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error); });
  },
  put: (store, v, k) => DB.run(store, 'readwrite', (s) => (k == null ? s.put(v) : s.put(v, k))),
  get: (store, k) => DB.run(store, 'readonly', (s) => s.get(k)),
  del: (store, k) => DB.run(store, 'readwrite', (s) => s.delete(k)),
  all: (store) => DB.run(store, 'readonly', (s) => s.getAll()),
};
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // vraag of iOS het niet mag opruimen

// ---------- opnames ----------
async function addRec(r) {
  r.id = r.id || Date.now() + '-' + Math.random().toString(36).slice(2, 6); r.at = r.at || Date.now();
  recs.unshift(r); renderRecs(); $('recs').hidden = false; showPane('recs');
  try { await DB.put('recs', { id: r.id, name: r.name, secs: r.secs, blob: r.blob, at: r.at, saved: !!r.saved }); r.stored = true; }
  catch (e) { r.stored = false; $('recNote').textContent = 'Let op: bewaren op dit toestel lukte niet (vol of privémodus). Tik op Bewaar/deel om de opname te houden.'; }
  renderRecs();
  return r;
}
async function delRec(r) {
  const i = recs.indexOf(r); if (i >= 0) recs.splice(i, 1);
  try { await DB.del('recs', r.id); } catch (e) {}
  renderRecs();
}
async function loadRecs() {
  let list = []; try { list = await DB.all('recs'); } catch (e) { return; }
  list.sort((a, b) => b.at - a.at).forEach((x) => { if (!recs.some((r) => r.id === x.id)) recs.push(Object.assign(x, { stored: true })); });
  recs.sort((a, b) => b.at - a.at); renderRecs();
}
const _share = share; // na delen ook 'gedeeld' onthouden
share = async (r) => { await _share(r); if (r.saved && r.id) DB.put('recs', { id: r.id, name: r.name, secs: r.secs, blob: r.blob, at: r.at, saved: true }).catch(() => {}); };

// ---------- klankdagboek ----------
const TAGS = ['Bas', 'Lead', 'Pad', 'Acid', 'Kick', 'Hat', 'Perc', 'FX'];
let sndFilter = '', sndCur = null, photoUrls = [];
const saveAB = () => { try { localStorage.setItem('ss-ab', JSON.stringify(AB)); } catch (e) {} };
const fmtDate = (t) => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
function sndMeta(x) {
  return [x.dev, fmtDate(x.at), x.shape && SHAPES[x.shape] ? SHAPES[x.shape].name : '', x.f0 ? noteOf(x.f0).name : '', x.fc ? 'filter ≈ ' + fmtHz(x.fc) : '', x.bpm ? x.bpm + ' BPM' : ''].filter(Boolean).join(' · ');
}
function drawWaveIn(c, wave, big) {
  const { g, w, h, dpr } = prep(c), acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim();
  if (!wave || !wave.length) return;
  let mx = 1e-3; wave.forEach((v) => (mx = Math.max(mx, Math.abs(v))));
  g.strokeStyle = acc; g.lineWidth = (big ? 3 : 2) * dpr; g.lineJoin = 'round'; g.beginPath();
  wave.forEach((v, i) => { const x = (i / (wave.length - 1)) * w, y = h / 2 - (v / mx) * (h / 2 - 3 * dpr); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
}
function showPane(p) {
  $('paneRecs').hidden = p !== 'recs'; $('paneSnd').hidden = p !== 'snd';
  $('tabRecs').setAttribute('aria-pressed', p === 'recs'); $('tabSnd').setAttribute('aria-pressed', p === 'snd');
  if (p === 'snd') renderSnd();
}
function renderSnd() {
  const used = TAGS.filter((t) => AB.some((x) => (x.tags || []).includes(t)));
  if (sndFilter && !used.includes(sndFilter)) sndFilter = '';
  const tb = $('sndTags'); tb.innerHTML = ''; tb.hidden = !used.length;
  ['', ...used].forEach((t) => { const b = document.createElement('button'); b.textContent = t || 'Alles'; b.setAttribute('aria-pressed', sndFilter === t); b.onclick = () => { sndFilter = t; renderSnd(); }; tb.appendChild(b); });
  const ul = $('sndList'); ul.innerHTML = '';
  const list = AB.filter((x) => !sndFilter || (x.tags || []).includes(sndFilter));
  if (!list.length) { ul.innerHTML = '<li class="empty">Nog geen klanken. Speel iets dat je goed vindt en tik op de knop hierboven.</li>'; return; }
  list.forEach((x) => {
    const li = document.createElement('li'); li.className = 'sndcard'; li.tabIndex = 0; li.setAttribute('role', 'button');
    const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    const d = document.createElement('div'), b = document.createElement('b'), m = document.createElement('small');
    b.textContent = x.name; m.textContent = sndMeta(x); d.append(b, m);
    if ((x.tags || []).length) { const t = document.createElement('span'); t.className = 'tagline'; t.textContent = x.tags.join(' · '); d.appendChild(t); }
    if (x.photo) { const p = document.createElement('i'); p.className = 'hasphoto'; p.textContent = '📷'; p.setAttribute('aria-label', 'met foto'); d.appendChild(p); }
    li.append(c, d); li.onclick = li.onkeydown = (e) => { if (e.type === 'keydown' && e.key !== 'Enter') return; openSnd(x); };
    ul.appendChild(li); requestAnimationFrame(() => drawWaveIn(c, x.wave));
  });
}
async function openSnd(x) {
  sndCur = x; photoUrls.forEach((u) => URL.revokeObjectURL(u)); photoUrls = [];
  $('sndName').value = x.name; $('sndMeta').textContent = sndMeta(x) + (x.dev ? '' : '');
  $('sndNote').value = x.note || '';
  const te = $('sndTagEdit'); te.innerHTML = '';
  TAGS.forEach((t) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', (x.tags || []).includes(t)); b.onclick = () => { x.tags = x.tags || []; const i = x.tags.indexOf(t); i >= 0 ? x.tags.splice(i, 1) : x.tags.push(t); b.setAttribute('aria-pressed', i < 0); saveAB(); }; te.appendChild(b); });
  $('sndImg').hidden = true; $('sndPhoto').textContent = '📷 Foto van je knoppen';
  if (x.photo) { try { const blob = await DB.get('photos', x.num); if (blob) { const u = URL.createObjectURL(blob); photoUrls.push(u); $('sndImg').src = u; $('sndImg').hidden = false; $('sndPhoto').textContent = 'Andere foto'; } } catch (e) {} }
  $('sndCmp').textContent = ctx ? 'Vergelijk met live' : 'Vergelijk met live (eerst aansluiten)'; $('sndCmp').disabled = !ctx;
  if (!$('sndDlg').open) $('sndDlg').showModal();
  requestAnimationFrame(() => drawWaveIn($('cSnd'), x.wave, true));
}
function closeSnd() { if (sndCur) { sndCur.name = $('sndName').value.trim() || sndCur.name; sndCur.note = $('sndNote').value; saveAB(); } $('sndDlg').close(); renderSnd(); renderAB(); }
async function shrinkPhoto(file) { // max 1280 px, JPEG: past ruim op het toestel
  const img = await createImageBitmap(file).catch(() => null); if (!img) return file;
  const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.85));
}
function delPhoto(num) { DB.del('photos', num).catch(() => {}); }
function shareSnd() { // kaart 1080×1350 met golf, gegevens, notitie
  const x = sndCur; if (!x) return; closeSndFields();
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d'), acc = VID_ACC[S.accent] || VID_ACC.amber;
  const gr = g.createLinearGradient(0, 0, 0, 1350); gr.addColorStop(0, '#1F232A'); gr.addColorStop(1, '#0B0D10'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  g.textBaseline = 'top'; g.fillStyle = '#F2F4F7'; g.font = "700 72px 'Bricolage Grotesque', sans-serif"; g.fillText(x.name, 80, 110, 920);
  g.fillStyle = '#A3ABB5'; g.font = '600 34px Figtree, sans-serif'; g.fillText(sndMeta(x), 80, 210, 920);
  let mx = 1e-3; x.wave.forEach((v) => (mx = Math.max(mx, Math.abs(v))));
  g.strokeStyle = acc; g.lineWidth = 10; g.lineJoin = 'round'; g.shadowColor = acc; g.shadowBlur = 30; g.beginPath();
  x.wave.forEach((v, i) => { const px = 80 + (i / (x.wave.length - 1)) * 920, py = 560 - (v / mx) * 220; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); g.shadowBlur = 0;
  g.fillStyle = '#F2F4F7'; g.font = '600 38px Figtree, sans-serif'; let y = 880, line = '';
  for (const w of (x.note || '').split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 920 && line) { g.fillText(line, 80, y); y += 52; line = w; } else line = t; }
  if (line) g.fillText(line, 80, y);
  g.fillStyle = '#A3ABB5'; g.font = '600 30px Figtree, sans-serif'; g.textAlign = 'right'; g.fillText('Timbrescope', 1000, 1270);
  cv.toBlob((b) => b && shareFiles([new File([b], x.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.png', { type: 'image/png' })]), 'image/png');
}
function closeSndFields() { if (sndCur) { sndCur.name = $('sndName').value.trim() || sndCur.name; sndCur.note = $('sndNote').value; saveAB(); } }

$('tabRecs').onclick = () => showPane('recs');
$('tabSnd').onclick = () => showPane('snd');
$('sndAdd').onclick = () => {
  if (!ctx) { $('sndAdd').textContent = 'Sluit eerst je apparaat aan (of Demo)'; return; }
  const n = AB.length; abSave();
  if (AB.length === n && $('abInfo').textContent === 'speel eerst een klank') { $('sndAdd').textContent = 'Het is stil: speel eerst iets'; setTimeout(() => ($('sndAdd').textContent = '＋ Bewaar wat nu klinkt'), 2500); return; }
  renderSnd(); openSnd(AB[0]);
};
$('sndClose').onclick = closeSnd;
$('sndDlg').addEventListener('cancel', (e) => { e.preventDefault(); closeSnd(); });
$('sndName').oninput = closeSndFields; $('sndNote').oninput = closeSndFields;
$('sndPhoto').onclick = () => $('sndPhotoIn').click();
$('sndPhotoIn').onchange = async () => {
  const f = $('sndPhotoIn').files[0]; $('sndPhotoIn').value = ''; if (!f || !sndCur) return;
  closeSndFields(); // eerst naam en notitie vasthouden
  try { await DB.put('photos', await shrinkPhoto(f), sndCur.num); sndCur.photo = true; saveAB(); openSnd(sndCur); }
  catch (e) { $('sndPhoto').textContent = 'Foto bewaren lukte niet'; }
};
$('sndCmp').onclick = () => {
  const i = AB.indexOf(sndCur); closeSnd(); if (i < 0 || !ctx) return;
  $('recs').hidden = true; abIdx = i; showView('ab'); renderAB();
};
$('sndShare').onclick = shareSnd;
$('sndDel').onclick = () => {
  const x = sndCur; if (!x || !confirm(x.name + ' verwijderen?')) return;
  const i = AB.indexOf(x); if (i >= 0) AB.splice(i, 1); if (abIdx >= AB.length || abIdx === i) abIdx = -1;
  if (x.photo) delPhoto(x.num); saveAB(); sndCur = null; $('sndDlg').close(); renderSnd(); renderAB();
};
loadRecs();
