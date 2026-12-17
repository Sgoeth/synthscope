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

// ---------- voorbeeld-opname in de demo ----------
// Een gemaakte track (F♯-mineur, 124 BPM, swing 58%) om te laten zien wat de analyse doet. Niet bewaard op het toestel.
async function makeExample() {
  const sr = 44100, beat = 60 / 124, bar = beat * 4, s16 = beat / 4, dur = bar * 24;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OAC(1, Math.ceil(sr * dur), sr), out = oc.createGain(); out.connect(oc.destination);
  const nb = oc.createBuffer(1, sr * 0.2, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const F = (m) => 440 * Math.pow(2, (m - 69) / 12), bassNotes = [42, 42, 45, 42, 42, 42, 49, 40]; // F♯2 A2 C♯3 E2
  const parts = [[0, 4, 'intro'], [4, 8, 'build'], [8, 16, 'drop'], [16, 20, 'break'], [20, 24, 'drop2']];
  const note = (t, m, len, fc, q, gain) => {
    const o = oc.createOscillator(), f = oc.createBiquadFilter(), g = oc.createGain(); o.type = 'sawtooth'; o.frequency.value = F(m);
    f.type = 'lowpass'; f.frequency.value = fc; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.setTargetAtTime(gain * 0.6, t + 0.01, 0.08); g.gain.setTargetAtTime(0, t + len - 0.03, 0.01);
    o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
  };
  const noise = (t, type, fq, q, gain, dec) => {
    const n = oc.createBufferSource(), f = oc.createBiquadFilter(), g = oc.createGain(); n.buffer = nb; f.type = type; f.frequency.value = fq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + dec + 0.02);
  };
  for (const [a, z, nm] of parts) {
    for (let b = a; b < z; b++) for (let k = 0; k < 4; k++) {
      const t = b * bar + k * beat, i = (b * 4 + k) % 8, p = (b - a) / (z - a);
      if (nm === 'break') { if (k === 0) note(t, bassNotes[i] - 12 + 12, bar - 0.05, 900, 1, 0.12); continue; }
      const fc = nm === 'intro' ? 500 : nm === 'build' ? 500 * Math.pow(10, p + k / 16) : nm === 'drop' ? 2200 : 3500;
      note(t + beat / 2, bassNotes[i], beat / 2 - 0.02, fc, nm === 'intro' ? 1 : 4, nm === 'intro' ? 0.16 : 0.24); // bas op de offbeat
      if (nm === 'drop' || nm === 'drop2') { // kick F♯1, clap op 2 en 4
        const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(46.25, t + 0.07);
        g.gain.setValueAtTime(nm === 'drop2' ? 0.95 : 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42); o.connect(g).connect(out); o.start(t); o.stop(t + 0.44);
        if (k % 2) noise(t, 'bandpass', 1500, 1.2, 0.45, 0.18);
      }
      for (let h = 0; h < 4; h++) { // hats op de 16e met 58% swing
        const ht = t + Math.floor(h / 2) * 2 * s16 + (h % 2 ? 0.58 * 2 * s16 : 0);
        noise(ht, 'highpass', 8000, 0.7, (nm === 'intro' ? 0.06 : 0.1) * (h === 2 ? 1.8 : 1), 0.045);
      }
    }
  }
  const buf = await oc.startRendering(), x = buf.getChannelData(0);
  let pk = 1e-3; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  for (let i = 0; i < x.length; i++) x[i] *= 0.94 / pk; // piek op −0,5 dB
  return { blob: wavBlob([x], sr), name: 'Voorbeeld-track-demo.wav', secs: Math.round(dur), example: true, at: Date.now() };
}
let exampleBusy = false;
async function addExample() {
  if (exampleBusy || recs.some((r) => r.example)) return; exampleBusy = window.exampleBusyNow = true; renderRecs();
  try { const r = await makeExample(); recs.push(r); recs.sort((a, b) => (b.example ? 1 : 0) - (a.example ? 1 : 0) || b.at - a.at); renderRecs(); $('showRecs').classList.add('dotnew'); } catch (e) {}
  exampleBusy = window.exampleBusyNow = false; renderRecs();
}
const _openDemo = openDemo;
openDemo = async (...a) => { await _openDemo(...a); setTimeout(addExample, 50); };
$('showRecs').addEventListener('click', () => $('showRecs').classList.remove('dotnew'));
