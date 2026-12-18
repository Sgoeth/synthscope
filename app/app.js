// Timbrescope: zie wat je synth of drumcomputer doet.
// Live golf, spectrogram, spectrum, vorm herkennen, A/B vergelijken, beat-view en opnemen.
// Deze webversie is het werkende prototype voor de latere iPhone-app.
const $ = (id) => document.getElementById(id);
i18nDom(document.body); // vaste teksten in de pagina naar de gekozen taal
const SEP = '\u2003'; // ruimte tussen waarden, in plaats van een punt
const NOTES_S = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NOTES_F = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const nn = (m) => (S.names === 'flat' ? NOTES_F : NOTES_S)[(m + 1200) % 12] + (Math.floor(m / 12) - 1);
const USB_HINT = /s-?1|t-?8|j-?6|p-?6|e-?4|roland|aira|usb|op-?1|ep-?1|teenage|elektron|digitakt|digitone|syntakt|mpc|polyend|volt|motu|focusrite|scarlett|irig|audient|steinberg|interface/i; // USB-apparaten eerst kiezen

// ---------- instellingen (bewaard op het toestel) ----------
const DEF = {
  theme: 'auto', accent: 'amber', text: 'normaal', layout: 'stage', strip: true,
  speed: 'snel', zoom: 3, hist: 3, scale: 'auto', range: 'vol', explain: true,
  lineW: 'normaal', specStyle: 'bars', peakLine: true, trackSec: 4, a4: 440, names: 'sharp', wake: true,
  // indeling per tab: eerste = groot, dan de twee kleine
  slots: { synth: ['wave', 'spec', 'ptrack'], beat: ['kick', 'groove', 'lanes'], ab: ['spec', 'wave', 'change'] },
  show: { wave: true, shape: true, ptrack: true, sgram: true, spec: true, tiles: true, ab: true, change: true, btiles: true, lanes: true, kick: true, bands: true, groove: true },
};
// snel = direct reageren, rustig = makkelijker aflezen
const SPEEDS = {
  snel: { smooth: 0.15, hold: 400, pitchEvery: 50, shapeMix: 0.6, label: tx('Snel') },
  normaal: { smooth: 0.45, hold: 800, pitchEvery: 80, shapeMix: 0.4, label: tx('Normaal') },
  rustig: { smooth: 0.75, hold: 1500, pitchEvery: 120, shapeMix: 0.25, label: tx('Rustig') },
};
const RANGES = { vol: [30, 16000], bas: [30, 2000] };
let S = load('ss-settings', DEF);
S = Object.assign({}, DEF, S, { show: Object.assign({}, DEF.show, S.show || {}), slots: JSON.parse(JSON.stringify(Object.assign({}, DEF.slots, S.slots || {}))) });
const PANELS = { wave: tx('Golf'), shape: tx('Vorm'), ptrack: tx('Toonhoogte over tijd'), sgram: tx('Spectrogram'), spec: tx('Spectrum'), change: tx('Knop-coach'), lanes: tx('Wie speelt wanneer'), kick: tx('Kicks'), bands: tx('Laag / midden / hoog'), groove: tx('Swing + kick-stemming') };
const SYNTH_P = ['wave', 'shape', 'ptrack', 'sgram', 'spec', 'change'];
const VIEW_PANELS = { synth: SYNTH_P, ab: SYNTH_P, beat: ['kick', 'groove', 'lanes', 'bands'] };
if (S.slots.beat.join() === 'kick,lanes,bands') S.slots.beat = DEF.slots.beat.slice(); // oude standaard: nieuwe meter tonen
for (const v in DEF.slots) { // kapotte of oude indeling herstellen
  const s = S.slots[v];
  if (!Array.isArray(s) || s.length !== 3 || new Set(s).size !== 3 || !s.every((k) => VIEW_PANELS[v].includes(k))) S.slots[v] = DEF.slots[v].slice();
}
const LW = () => ({ dun: 0.6, normaal: 1, dik: 1.7 })[S.lineW] || 1;
const TS = () => (S.text === 'groot' ? 1.25 : 1);
function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function save() { try { localStorage.setItem('ss-settings', JSON.stringify(S)); } catch (e) {} }

// ---------- kleuren en weergave ----------
const C = {};
let LUT = null; // kleurenschaal voor het spectrogram
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  for (const k of ['acc', 'acc2', 'purple', 'ink', 'mute', 'accrgb', 'linergb', 'bg2']) C[k] = cs.getPropertyValue('--' + k).trim();
  LUT = buildLut();
  sgramReset = true;
  if (typeof drawShapeIcons === 'function') requestAnimationFrame(drawShapeIcons);
}
function hexRgb(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
function buildLut() {
  const light = document.documentElement.dataset.theme === 'light' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches);
  const stops = light
    ? [[0, hexRgb(C.bg2 || '#E8EBEF')], [0.35, hexRgb(C.acc2)], [0.7, hexRgb(C.acc)], [1, [20, 23, 26]]]
    : [[0, hexRgb(C.bg2 || '#121417')], [0.35, hexRgb(C.acc2)], [0.72, hexRgb(C.acc)], [1, [255, 246, 228]]];
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    for (let j = 0; j < 3; j++) out[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * f;
  }
  return out;
}
function applyTheme() {
  const de = document.documentElement;
  if (S.theme === 'auto') delete de.dataset.theme; else de.dataset.theme = S.theme;
  if (S.accent === 'amber') delete de.dataset.accent; else de.dataset.accent = S.accent;
  const tc = { black: '#000000', dark: '#121417', light: '#F7F8FA' }[S.theme];
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => (tc ? m.setAttribute('content', tc) : m.setAttribute('content', m.media.includes('light') ? '#F7F8FA' : '#121417')));
  readColors();
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', readColors);

// ---------- audio ----------
let ctx, stream, src, anT, an, anM, anFine, anLong, demoNodes = null, raf = 0;
let view = 'synth', frozen = false;
let anLfo, lfoSpec, anEnv, envBuf, envCT = 0, hatHP, anHat, hatBuf, tdW, tdLong, spec, specView, specLin, specFine, specOld = null, specOldAt = 0, lastChangeAt = 0;
const recs = [];

async function setupCtx() {
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ctx.onstatechange = recover; }
  if (ctx.state === 'suspended') await ctx.resume();
  // drie 'meters' op hetzelfde signaal:
  anT = ctx.createAnalyser(); anT.fftSize = 8192; // golf, piek, toonhoogte: altijd de nieuwste samples
  // METEN: vaste, geteste instellingen. Niet aan de snelheidsknop koppelen: dan worden de meetwaarden slechter.
  anM = ctx.createAnalyser(); anM.fftSize = 8192; anM.smoothingTimeConstant = 0.6;
  anFine = anM; // boventonen voor vorm herkennen: zelfde geteste meter
  // BEELD: spectrum en spectrogram mogen sneller reageren
  an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = SPEEDS[S.speed].smooth;
  anLong = ctx.createAnalyser(); anLong.fftSize = 32768; anLong.smoothingTimeConstant = 0; // hele kick
  // SWING: los pad (hoogdoorlaat + eigen meter), raakt de geteste meters niet
  hatHP = ctx.createBiquadFilter(); hatHP.type = 'highpass'; hatHP.frequency.value = 6000; hatHP.Q.value = 0.7;
  anHat = ctx.createAnalyser(); anHat.fftSize = 32768; anHat.smoothingTimeConstant = 0; hatHP.connect(anHat);
  hatBuf = new Float32Array(anHat.fftSize);
  // ENVELOPE: korte meter, elke 128 samples een punt (±2,7 ms)
  anLfo = ctx.createAnalyser(); anLfo.fftSize = 2048; anLfo.smoothingTimeConstant = 0; lfoSpec = new Float32Array(anLfo.frequencyBinCount);
  anEnv = ctx.createAnalyser(); anEnv.fftSize = 2048; anEnv.smoothingTimeConstant = 0; envBuf = new Float32Array(anEnv.fftSize); envCT = 0;
  tdW = new Float32Array(anT.fftSize); tdLong = new Float32Array(anLong.fftSize);
  await setupRing();
  spec = new Float32Array(anM.frequencyBinCount); specLin = new Float32Array(anM.frequencyBinCount);
  specView = new Float32Array(an.frequencyBinCount); specFine = spec;
}
function connectAll(node) { [anT, an, anM, anLong, hatHP, anEnv, anLfo, ringNode].forEach((a) => a && node.connect(a)); }

// ---------- laatste 30 sec altijd bijhouden (voor 'Bewaar wat net klonk') ----------
let ringNode = null; const ring = []; let ringLen = 0;
const RING_SEC = 30;
async function setupRing() {
  if (ringNode) return;
  const keep = (d) => { ring.push(d); ringLen += d.length; while (ringLen - ring[0].length > RING_SEC * ctx.sampleRate) ringLen -= ring.shift().length; };
  try {
    const code = "class R extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.i=0}process(inp){const c=inp[0]&&inp[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.i++]=c[k];if(this.i===4096){this.port.postMessage(this.b);this.b=new Float32Array(4096);this.i=0}}}return true}}registerProcessor('ring',R)";
    const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    ringNode = new AudioWorkletNode(ctx, 'ring', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
    ringNode.port.onmessage = (e) => keep(e.data);
  } catch (e) { // oudere Safari: ScriptProcessor
    ringNode = ctx.createScriptProcessor(4096, 1, 1);
    ringNode.onaudioprocess = (e) => keep(new Float32Array(e.inputBuffer.getChannelData(0)));
  }
  const mute = ctx.createGain(); mute.gain.value = 0; ringNode.connect(mute).connect(ctx.destination); // nodig zodat hij blijft draaien
}
function wavBlob(chunks, sr) {
  const n = chunks.reduce((a, c) => a + c.length, 0), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  let o = 44; for (const c of chunks) for (let i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 0x7fff, true);
  return new Blob([buf], { type: 'audio/wav' });
}
function saveLast() {
  if (!ringLen) return;
  const secs = Math.round(ringLen / ctx.sampleRate);
  addRec({ blob: wavBlob(ring.slice(), ctx.sampleRate), name: 'timbrescope-last-' + secs + 's-' + new Date().toISOString().slice(11, 19).replace(/:/g, '-') + '.wav', secs });
}

// kleuren voor gedeelde plaatjes (analyse-samenvatting)
const VID_ACC = { amber: '#FFB547', mint: '#5EE0C8', violet: '#B79CFF' };

async function openInput(deviceId) {
  stopAll();
  if ('audioSession' in navigator) { try { navigator.audioSession.type = 'play-and-record'; } catch (e) {} }
  if (_unmute) { _unmute.pause(); _unmute = null; }
  const a = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 }, latency: { ideal: 0 } };
  if (deviceId) a.deviceId = { exact: deviceId };
  stream = await navigator.mediaDevices.getUserMedia({ audio: a });
  await setupCtx();
  src = ctx.createMediaStreamSource(stream);
  connectAll(src);
  const track = stream.getAudioTracks()[0], label = track.label || tx('Ingang');
  curInput = { id: deviceId || track.getSettings().deviceId || null, label };
  track.onended = () => lostInput();
  const usb = USB_HINT.test(label) || !!(window.devMatch && devMatch(label));
  if (usb) try { localStorage.setItem('ss-hadusb', '1'); } catch (e) {}
  setDevice(label, usb ? 'usb' : 'mic');
  if (window.devOnInput) devOnInput(label, usb); // apparaat herkennen, passende tab
  go();
}

// ---------- onderbrekingen en losgekoppelde ingang ----------
// iOS pauzeert het geluid bij een telefoontje, Siri, vergrendelen of een andere app.
let curInput = null, recovering = false;
async function recover() {
  if (!ctx || recovering || document.visibilityState !== 'visible' || !document.body.classList.contains('live')) return;
  recovering = true;
  try {
    if (stream && stream.getAudioTracks().some((t) => t.readyState === 'ended')) await openInput(curInput && curInput.id).catch(() => lostInput());
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
  } finally { recovering = false; }
  $('pausedNote').hidden = ctx.state === 'running';
}
document.addEventListener('visibilitychange', recover);
addEventListener('pageshow', recover);
document.addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running') recover(); }); // soms mag hervatten pas na een tik
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', async () => {
  if (!stream || !curInput) return;
  let devs = []; try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (e) { return; }
  const usb = USB_HINT.test(curInput.label);
  const still = devs.some((d) => (usb ? d.label === curInput.label : d.deviceId === curInput.id || !curInput.id));
  if (!still) lostInput();
});
function lostInput() {
  if (!stream) return;
  if (rec) rec.stop();
  stopAll(); curInput = null;
  document.body.classList.remove('live');
  $('stage').hidden = true; $('tabs').hidden = true; $('dock').hidden = true; $('ab').hidden = true; $('sTiles').hidden = true; $('bTiles').hidden = true; $('stageHint').hidden = true;
  $('connect').hidden = false; $('connectMsg').hidden = false;
  $('connectMsg').textContent = tx('De ingang is weggevallen (kabel los of apparaat uit). Sluit opnieuw aan en tik op Start.') + (recs.length ? ' ' + tx('Je opnames staan onder Bewaard.') : '');
  setDevice(tx('Ingang'), '');
  cancelAnimationFrame(raf); keepAwake();
}

async function openDemo() {
  stopAll();
  unmuteIOS();
  await setupCtx();
  const out = ctx.createGain(); out.gain.value = 0.5;
  connectAll(out); out.connect(ctx.destination);
  demoNodes = { out, timer: 0, step: 0, start: ctx.currentTime };
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const spb = 60 / 124 / 4; // zestiende noten op 124 BPM
  const seq = [33, 33, 45, 33, 36, 33, 40, 33]; // A1-baslijn
  let next = ctx.currentTime + 0.05;
  const tick = () => {
    while (next < ctx.currentTime + 0.2) {
      const s = demoNodes.step++, t = next, beat = view === 'beat';
      if (beat && s % 4 === 0) { // kick
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
        g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        o.connect(g).connect(out); o.start(t); o.stop(t + 0.45);
      }
      if (beat && s % 8 === 4) { // clap
        const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        n.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2;
        g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        n.connect(f).connect(g).connect(out); n.start(t);
      }
      if (beat) { // hats op elke 16e, met 58% swing (zoals Shuffle op een drumcomputer)
        const ht = t + (s % 2 ? ((window.DEMO_SWING || 0.58) - 0.5) * 2 * spb : 0), acc = s % 4 === 2 ? 0.35 : 0.16;
        const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 8000;
        g.gain.setValueAtTime(acc, ht); g.gain.exponentialRampToValueAtTime(0.001, ht + 0.05);
        n.connect(f).connect(g).connect(out); n.start(ht);
      }
      if (s % (beat ? 2 : 4) === 0) { // bas-synth, filter gaat langzaam open en dicht
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        const DEMO = ['sawtooth', 'square', 'triangle', 'sine', 'pulse', 'p33', 'p16', 'p12', 's12', 's135', 'noise'];
        const shp = window.DEMO_TEST && window.DEMO_TEST.shape ? window.DEMO_TEST.shape : beat ? 'sawtooth' : DEMO[Math.floor(s / 32) % DEMO.length];
        if (shp === 'pulse') o.setPeriodicWave(pulseWave());
        else if (shp[0] === 'p') o.setPeriodicWave(pulseWave(+shp.slice(1) / 100));
        else if (shp === 's12') o.setPeriodicWave(partialWave('s12', [1, 0.5]));
        else if (shp === 's135') o.setPeriodicWave(partialWave('s135', [1, 0, 1 / 3, 0, 1 / 5]));
        else if (shp === 'noise') { o.type = 'sine'; const n = ctx.createBufferSource(), ng = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; ng.gain.value = 0.5; n.connect(ng).connect(f); n.start(t); n.stop(t + spb * 3.7); }
        else o.type = shp;
        const up = beat || window.DEMO_TEST ? 0 : window.DEMO_OCT != null ? window.DEMO_OCT : 24; // synth-demo hoger: een iPhone-speaker laat onder ±200 Hz bijna niets horen
        o.frequency.value = 440 * Math.pow(2, (seq[(s / 2) % 8] + up - 69) / 12);
        const sweep = 0.5 + 0.5 * Math.sin((t - demoNodes.start) * 0.35);
        f.type = 'lowpass';
        if (beat) { f.Q.value = 9; f.frequency.value = 200 + sweep * 2600; } else { f.Q.value = 1; f.frequency.value = 2500 + sweep * 6000; }
        const T = window.DEMO_TEST; // alleen voor tests: vaste cutoff, LFO of ADSR
        if (T && T.fc) { f.frequency.value = T.fc; f.Q.value = T.q || 0.707; }
        let f2 = null; if (T && T.p24) { f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = T.fc; f2.Q.value = 0.54; f.Q.value = 1.31; }
        if (T && T.lfo) { if (!demoNodes.lfo) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = T.lfo; lg.gain.value = (T.fc || 2000) * 0.6; l.connect(lg); l.start(); demoNodes.lfo = lg; } demoNodes.lfo.connect(f.frequency); }
        let len = beat ? spb * 1.8 : spb * 3.6;
        if (T && T.adsr) { const [A, D, Sl, R, G] = T.adsr; len = G + R + 0.05; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + A); g.gain.setTargetAtTime(0.35 * Sl, t + A, D / 4); g.gain.setValueAtTime(0.35 * Sl, t + G); g.gain.setTargetAtTime(0, t + G, R / 4); }
        else { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + len); }
        if (f2) o.connect(f).connect(f2).connect(g).connect(out); else o.connect(f).connect(g).connect(out);
        o.start(t); o.stop(t + len + 0.02);
      }
      next += spb;
    }
  };
  tick(); demoNodes.timer = setInterval(tick, 50);
  setDevice('Demo', 'demo');
  go();
}

// iPhone: met de stilteschakelaar aan is webgeluid standaard stil. 'playback' (Safari 16.4+) of een stil
// <audio>-element zet het geluid op het mediakanaal, zodat je de demo wel hoort.
let _unmute = null;
function unmuteIOS() {
  if ('audioSession' in navigator) { try { navigator.audioSession.type = 'playback'; } catch (e) {} return; }
  if (_unmute) return;
  const b = wavBlob([new Float32Array(4410)], 44100); _unmute = new Audio(URL.createObjectURL(b)); _unmute.loop = true; _unmute.volume = 0.01;
  _unmute.setAttribute('playsinline', ''); _unmute.play().catch(() => {});
}
const _waves = {};
function pulseWave(d = 0.25) {
  // pulsgolf: de browser heeft die niet ingebouwd, dus zelf opbouwen uit boventonen
  if (_waves[d]) return _waves[d];
  const N = 64, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) re[n] = (2 / (n * Math.PI)) * Math.sin(Math.PI * n * d);
  return (_waves[d] = ctx.createPeriodicWave(re, im));
}
function partialWave(key, amps) { // sinussen opgeteld, bijv. Sine 1,3,5
  if (_waves[key]) return _waves[key];
  const re = new Float32Array(amps.length + 1), im = new Float32Array(amps.length + 1);
  amps.forEach((a, i) => (im[i + 1] = a));
  return (_waves[key] = ctx.createPeriodicWave(re, im));
}

function stopAll() {
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
  if (src) { src.disconnect(); src = null; }
  if (demoNodes) { clearInterval(demoNodes.timer); demoNodes.out.disconnect(); demoNodes = null; }
}

function setDevice(name, kind) { $('devName').textContent = name.replace(/^Roland\s+/i, ''); $('dev').title = name; $('dot').className = kind; }

function go() {
  $('connect').hidden = true; $('connectMsg').hidden = true; $('pausedNote').hidden = true;
  $('tabs').hidden = false; $('dock').hidden = false; $('stage').hidden = false;
  document.body.classList.add('live'); keepAwake();
  showView(view);
  shapeSmooth = null; waveHist.length = 0; kickHist.length = 0; kickLive.length = 0; specOld = null; hits.length = 0; kickOnsets.length = 0;
  envPts.length = 0; notes.length = 0; curNote = null; envCT = 0; centHist.length = 0; filt.hist.length = 0; coachLog.length = 0;
  sgramReset = true; specPeak = null;
  cancelAnimationFrame(raf); loop();
}

// ---------- analyse ----------
function pitch(buf, sr, lo = 30, hi = 1000, off = 0, n = 2048) {
  // McLeod-methode (NSDF): betrouwbaar, weinig octaaffouten
  let rms = 0;
  for (let i = off; i < off + n; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / n) < 0.01) return 0;
  const minL = Math.floor(sr / hi), maxL = Math.min(Math.floor(sr / lo), n - 2);
  const ns = new Float32Array(maxL + 2);
  for (let l = 1; l <= maxL + 1; l++) {
    let ac = 0, m = 0;
    for (let i = off; i < off + n - l; i++) { ac += buf[i] * buf[i + l]; m += buf[i] * buf[i] + buf[i + l] * buf[i + l]; }
    ns[l] = m > 0 ? (2 * ac) / m : 0;
  }
  let l = 1; while (l < maxL && ns[l] > 0) l++;
  const peaks = []; let best = 0;
  for (; l < maxL; l++) if (l >= minL && ns[l] > 0 && ns[l] > ns[l - 1] && ns[l] >= ns[l + 1]) { peaks.push(l); best = Math.max(best, ns[l]); }
  pitchClarity = best;
  if (best < 0.6) return 0;
  const L = peaks.find((x) => ns[x] >= best * 0.9);
  if (!L) return 0;
  const a = ns[L - 1], b = ns[L], d = ns[L + 1];
  return sr / (L + ((a - d) / (2 * (a - 2 * b + d)) || 0));
}
function noteOf(f) {
  const m = 69 + 12 * Math.log2(f / S.a4), r = Math.round(m);
  return { name: nn(r), cents: Math.round((m - r) * 100) };
}
function fmtHz(f) { return f >= 1000 ? (f / 1000).toFixed(1).replace('.', DEC) + ' kHz' : Math.round(f) + ' Hz'; }
function bandEnergy(lo, hi) {
  const bw = ctx.sampleRate / anM.fftSize;
  let s = 0; const a = Math.max(1, Math.floor(lo / bw)), b = Math.min(specLin.length - 1, Math.ceil(hi / bw));
  for (let i = a; i <= b; i++) s += specLin[i];
  return s / (b - a + 1);
}

const env = { level: -120, peak: 0, peakAt: 0, decayMs: 0, armed: false };
const hits = [], kickOnsets = [];
const bands = { low: { avg: 0, last: 0 }, mid: { avg: 0, last: 0 }, high: { avg: 0, last: 0 } };
const kickHzList = [];
let clipAt = -1e9; // laatste keer dat het signaal echt tegen 0 dB werd afgekapt (3 samples op rij)
let peakHold = -Infinity, peakHoldAt = 0, kickShot = null, kickHz = 0, kickDecay = 0;
const FAST = 2048; // nieuwste ±43 ms voor piek en niveau

function analyse(now) {
  anT.getFloatTimeDomainData(tdW);
  anM.getFloatFrequencyData(spec);
  an.getFloatFrequencyData(specView);
  for (let i = 0; i < spec.length; i++) specLin[i] = Math.pow(10, spec[i] / 20);

  let pk = 0, rms = 0;
  let run = 0;
  for (let i = 0; i < tdW.length; i++) { const v = Math.abs(tdW[i]); if (v > pk) pk = v; rms += tdW[i] * tdW[i]; if (v >= 0.99) { if (++run === 3) clipAt = now; } else run = 0; }
  rms = Math.sqrt(rms / tdW.length);
  const pdb = pk > 0 ? 20 * Math.log10(pk) : -Infinity;
  if (pdb > peakHold || now - peakHoldAt > 1500) { peakHold = pdb; peakHoldAt = now; }

  // decay: van piek tot 20 dB eronder
  const ldb = rms > 0 ? 20 * Math.log10(rms) : -120;
  if (ldb > env.level + 6 && ldb > -45) { env.peak = ldb; env.peakAt = now; env.armed = true; }
  if (env.armed && ldb > env.peak) env.peak = ldb;
  if (env.armed && ldb < env.peak - 20) { env.decayMs = now - env.peakAt; env.armed = false; }
  if (env.armed && now - env.peakAt > 3000) { env.decayMs = 3000; env.armed = false; }
  env.level = ldb;

  const e = { low: bandEnergy(30, 150), mid: bandEnergy(300, 3000), high: bandEnergy(6000, 16000) };
  for (const k of ['low', 'mid', 'high']) {
    const b = bands[k];
    const db = 20 * Math.log10(e[k] + 1e-12), avgDb = 20 * Math.log10(b.avg + 1e-12);
    if (db > avgDb + 6 && db > -95 && now - b.last > 110) {
      b.last = now; hits.push({ k, t: now, v: e[k] });
      if (k === 'low' && view === 'beat') onKick(now); // in Synth zijn lage tonen basnoten, geen kicks
    }
    b.avg = b.avg * 0.92 + e[k] * 0.08; b.now = e[k];
  }
  while (hits.length && now - hits[0].t > 4000) hits.shift();
}

// beeld: de lijn verschijnt meteen bij de kick en groeit mee; de meting hieronder wacht nog steeds 450 ms
const kickLive = [];
function kickLiveStart() {
  anLong.getFloatTimeDomainData(tdLong);
  const sr = ctx.sampleRate, end = tdLong.length;
  let start = end - Math.floor(sr * 0.25), mx = 0;
  for (let i = start; i < end; i++) mx = Math.max(mx, Math.abs(tdLong[i]));
  for (let i = start; i < end; i++) if (Math.abs(tdLong[i]) > mx * 0.3) { start = Math.max(0, i - 40); break; }
  const k = { line: new Float32Array(PTS), t0: ctx.currentTime - (end - start) / sr, done: false };
  kickLive.push(k); kickHist.unshift(k.line); if (kickHist.length > 16) kickHist.pop();
  kickLiveDraw(k); return k;
}
function kickLiveDraw(k) {
  anLong.getFloatTimeDomainData(tdLong);
  const sr = ctx.sampleRate, len = Math.floor(sr * 0.45);
  const start = Math.round(tdLong.length - (ctx.currentTime - k.t0) * sr);
  const part = new Float32Array(len); // wat nog niet geklonken heeft blijft 0
  for (let i = 0; i < len && start + i < tdLong.length; i++) part[i] = start + i >= 0 ? tdLong[start + i] : 0;
  k.line.set(snapshot(part, 0, len));
}
function onKick(now) {
  kickOnsets.push(now); while (kickOnsets.length > 12) kickOnsets.shift();
  const live = kickLiveStart();
  setTimeout(() => { // na 450 ms zit de hele kick in de lange buffer
    anLong.getFloatTimeDomainData(tdLong);
    const sr = ctx.sampleRate, len = Math.floor(sr * 0.45);
    let start = tdLong.length - Math.floor(sr * 0.55), mx = 0;
    for (let i = start; i < start + Math.floor(sr * 0.2); i++) mx = Math.max(mx, Math.abs(tdLong[i]));
    for (let i = start; i < tdLong.length; i++) if (Math.abs(tdLong[i]) > mx * 0.3) { start = Math.max(0, i - 40); break; }
    kickShot = tdLong.slice(start, start + len);
    live.line.set(snapshot(kickShot, 0, kickShot.length)); live.done = true; kickLive.splice(kickLive.indexOf(live), 1);
    // toon meten op een laagdoorlaat-kopie (±300 Hz), zodat hats die tegelijk vallen de meting niet storen
    const lp = new Float32Array(kickShot.length), k1 = 1 - Math.exp(-2 * Math.PI * 300 / sr); let y = 0;
    for (let i = 0; i < lp.length; i++) { y += k1 * (kickShot[i] - y); lp[i] = y; }
    kickHz = pitch(lp, sr, 30, 200, Math.floor(sr * 0.09), Math.floor(sr * 0.1));
    if (kickHz > 25 && kickHz < 200) { kickHzList.push(kickHz); if (kickHzList.length > 5) kickHzList.shift(); }
    let p = 0; for (let i = 0; i < kickShot.length; i++) p = Math.max(p, Math.abs(kickShot[i]));
    const win = Math.floor(sr * 0.01); kickDecay = 450;
    for (let i = 0; i + win < kickShot.length; i += win) {
      let m = 0; for (let j = i; j < i + win; j++) m = Math.max(m, Math.abs(kickShot[j]));
      if (i > sr * 0.02 && m < p * 0.1) { kickDecay = Math.round((i / sr) * 1000); break; }
    }
  }, 450);
}

function bpm() {
  if (kickOnsets.length < 4) return 0;
  const d = []; for (let i = 1; i < kickOnsets.length; i++) d.push(kickOnsets[i] - kickOnsets[i - 1]);
  d.sort((a, b) => a - b);
  let b = 60000 / d[Math.floor(d.length / 2)];
  while (b < 75) b *= 2; while (b > 170) b /= 2;
  return Math.round(b);
}

// ---------- tekenen: basis ----------
// Snelheid: tekenen op max 2x scherpte (een 3x-scherm tekent anders ruim 2x zoveel pixels; lijnen zie je even scherp).
// Haalt een toestel geen vloeiend beeld, dan tekent de app tijdelijk lichter (1,5x en minder spoorlijnen). Meten blijft gelijk.
const PERF = { lite: false, avg: 16.7, t: 0 };
const DPR_MAX = () => Math.min(2, window.devicePixelRatio || 1);
const DPR = () => Math.min(PERF.lite ? 1.5 : 2, window.devicePixelRatio || 1);
function perfTick(now, dt) {
  PERF.avg += (dt - PERF.avg) * 0.05;
  const want = PERF.lite ? PERF.avg > 18 : PERF.avg > 24; // terug naar vol pas als het ruim weer gaat
  if (want === PERF.lite) { PERF.t = now; return; }
  if (now - PERF.t > (PERF.lite ? 8000 : 2000)) { PERF.lite = !PERF.lite; PERF.t = now; }
}
function prep(c) {
  const dpr = DPR(), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.clearRect(0, 0, w, h); return { g, w, h, dpr };
}
const visible = (id) => { const el = $(id); return el && el.offsetParent !== null; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); }

// trigger vanaf het nieuwste stuk, zodat je ziet wat er NU klinkt
function triggerEnd(buf, n) {
  for (let i = buf.length - n; i > 1; i--) if (buf[i - 1] < 0 && buf[i] >= 0) return i;
  return buf.length - n;
}

// ---------- golf: gestapelde historie ----------
const waveHist = []; let waveHistAt = 0, waveNorm = 0.02;
const STACK = 32, PTS = 256;

function snapshot(buf, start, n, norm) {
  let pk = 0.02; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(buf[start + i] || 0));
  if (norm) pk = norm;
  const out = new Float32Array(PTS);
  for (let i = 0; i < PTS; i++) out[i] = (buf[start + Math.floor((i / (PTS - 1)) * (n - 1))] || 0) / pk;
  return out;
}

function drawStack(c, hist, maxLines, overlay) {
  const { g, w, h, dpr } = prep(c);
  const single = maxLines <= 1;
  const base = single ? h / 2 : h * 0.8, amp = single ? h * 0.42 : h * 0.17, rise = single ? 0 : (h * 0.62) / maxLines;
  g.lineJoin = 'round';
  if (single) { g.strokeStyle = 'rgba(' + C.linergb + ',.14)'; g.lineWidth = dpr; g.beginPath(); g.moveTo(0, base); g.lineTo(w, base); g.stroke(); }
  for (let k = Math.min(hist.length, maxLines) - 1; k >= 0; k--) {
    if (PERF.lite && k % 2) continue; // trage telefoon: om de lijn
    const line = hist[k], y0 = base - k * rise, newest = k === 0, fade = 1 - k / maxLines;
    g.strokeStyle = newest ? C.acc : 'rgba(' + C.linergb + ',' + (0.08 + 0.42 * fade * fade).toFixed(3) + ')';
    g.lineWidth = (newest ? 2.5 : 1) * LW() * dpr;
    g.beginPath();
    for (let i = 0; i < PTS; i++) { const x = (i / (PTS - 1)) * w, y = y0 - Math.max(-1.6, Math.min(1.6, line[i])) * amp; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  if (overlay) { // bewaarde klank (A/B) als stippellijn over de nieuwste lijn
    g.strokeStyle = C.ink; g.globalAlpha = 0.7; g.lineWidth = 1.5 * dpr; g.setLineDash([5 * dpr, 4 * dpr]); g.beginPath();
    for (let i = 0; i < PTS; i++) { const x = (i / (PTS - 1)) * w, y = base - overlay[i] * amp; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
}

function waveWindow(f0) {
  const sr = ctx.sampleRate;
  return Math.round(Math.min(tdW.length * 0.7, f0 ? (sr / f0) * S.zoom : 340 * S.zoom));
}

function drawWave(f0, now) {
  const n = waveWindow(f0), start = triggerEnd(tdW, n);
  let pk = 0; for (let i = start; i < start + n; i++) pk = Math.max(pk, Math.abs(tdW[i]));
  waveNorm = Math.max(pk, waveNorm * 0.96, 0.02);
  const lines = S.hist ? STACK : 1;
  const interval = S.hist ? (S.hist * 1000) / STACK : 0;
  const ov = abSel() ? abSel().wave : null;
  if (pk < 0.03) { // stilte: historie niet vervuilen met opgeblazen ruis
    if (waveHist.length) drawStack($('cWave'), waveHist, lines, ov); else prep($('cWave'));
    return;
  }
  const norm = S.scale === 'echt' ? 1 : Math.max(pk, waveNorm * 0.35);
  const snap = snapshot(tdW, start, n, norm);
  if (!waveHist.length || now - waveHistAt > interval) { waveHist.unshift(snap); waveHistAt = now; }
  else waveHist[0] = snap;
  while (waveHist.length > lines) waveHist.pop();
  drawStack($('cWave'), waveHist, lines, ov);
}

// ---------- spectrum met piekhoudlijn ----------
const fAt = (t) => { const [a, b] = RANGES[S.range]; return a * Math.pow(b / a, t); };
const tOf = (f) => { const [a, b] = RANGES[S.range]; return Math.log(f / a) / Math.log(b / a); };
let specPeak = null;

function binsMax(arr, bw, f0, f1) {
  let m = -140; for (let i = Math.floor(f0 / bw); i <= Math.ceil(f1 / bw) && i < arr.length; i++) if (arr[i] > m) m = arr[i];
  return m;
}
const norm01 = (db) => Math.max(0, Math.min(1, (db + 100) / 80));

function axisLabels(g, w, h, dpr) {
  const marks = S.range === 'bas' ? [50, 100, 200, 500, 1000] : [50, 100, 200, 500, 1000, 2000, 5000, 10000];
  g.fillStyle = C.mute; g.font = 11 * TS() * dpr + 'px system-ui, -apple-system, sans-serif'; g.textBaseline = 'bottom';
  let last = -1e9;
  for (const f of marks) {
    const x = tOf(f) * w; if (x < 14 * dpr || x > w - 20 * dpr || x - last < 30 * dpr) continue; // klein beeld: labels niet over elkaar
    g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x - 8 * dpr, h); last = x;
  }
}

function drawSpec(res, saved) {
  const c = $('cSpec'), { g, w, h, dpr } = prep(c);
  const bw = ctx.sampleRate / an.fftSize, cols = Math.max(24, Math.floor(w / (6 * dpr))), ch = h - 14 * dpr;
  if (!specPeak || specPeak.length !== cols) specPeak = new Float32Array(cols);
  const fall = (S.speed === 'rustig' ? 0.004 : S.speed === 'normaal' ? 0.008 : 0.015) * (frameDt / 16.7);
  const line = S.specStyle === 'line', pts = [];
  for (let c2 = 0; c2 < cols; c2++) {
    const f0 = fAt(c2 / cols), f1 = fAt((c2 + 1) / cols);
    const v = Math.max(0.02, norm01(binsMax(specView, bw, f0, f1))), bh = v * ch;
    specPeak[c2] = Math.max(v, specPeak[c2] - fall);
    if (line) pts.push(ch - bh);
    else { g.fillStyle = res && f1 > res * 0.85 && f0 < res * 1.15 ? C.acc2 : C.acc; rr(g, (c2 / cols) * w, ch - bh, (w / cols) * 0.7, bh, 2 * dpr); }
    if (S.peakLine) { g.fillStyle = C.ink; g.fillRect((c2 / cols) * w, ch - specPeak[c2] * ch - dpr, (w / cols) * 0.7, 1.5 * dpr); }
  }
  if (line) { // vloeiende lijn met vulling
    const X = (i) => ((i + 0.35) / cols) * w;
    g.beginPath(); g.moveTo(X(0), ch); pts.forEach((y, i) => g.lineTo(X(i), y)); g.lineTo(X(cols - 1), ch); g.closePath();
    g.fillStyle = 'rgba(' + C.accrgb + ',.25)'; g.fill();
    g.beginPath(); pts.forEach((y, i) => (i ? g.lineTo(X(i), y) : g.moveTo(X(i), y)));
    g.strokeStyle = C.acc; g.lineWidth = 2 * LW() * dpr; g.lineJoin = 'round'; g.stroke();
    if (res) { const x = tOf(res) * w; g.strokeStyle = C.acc2; g.lineWidth = 1.5 * dpr; g.setLineDash([3 * dpr, 3 * dpr]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); g.setLineDash([]); }
  }
  if (saved) { // bewaarde klank (A/B)
    g.strokeStyle = C.ink; g.globalAlpha = 0.75; g.lineWidth = 1.5 * dpr; g.setLineDash([5 * dpr, 4 * dpr]); g.beginPath();
    for (let i = 0; i < 160; i++) {
      const f = 30 * Math.pow(16000 / 30, i / 159); const t = tOf(f); if (t < 0 || t > 1) continue;
      const y = ch - norm01(saved[i]) * ch; i ? g.lineTo(t * w, y) : g.moveTo(t * w, y);
    }
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }
  axisLabels(g, w, h, dpr);
}

// ---------- spectrogram (waterval) ----------
let sgramReset = true, sgImg = null, sgAcc = 0;
function drawSgram() {
  const c = $('cSgram'), dpr = DPR_MAX();
  const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
  if (!w || !h) return;
  const g = c.getContext('2d');
  if (c.width !== w || c.height !== h || sgramReset) {
    c.width = w; c.height = h; sgramReset = false;
    g.fillStyle = 'rgb(' + LUT[0] + ',' + LUT[1] + ',' + LUT[2] + ')'; g.fillRect(0, 0, w, h);
    sgImg = g.createImageData(1, h);
  }
  sgAcc += (frameDt / 1000) * 60 * Math.max(1, Math.round(dpr)); // vaste snelheid in pixels per seconde
  const step = Math.floor(sgAcc); if (!step) return; sgAcc -= step;
  g.drawImage(c, -step, 0);
  const bw = ctx.sampleRate / an.fftSize, d = sgImg.data;
  for (let y = 0; y < h; y++) {
    const t0 = 1 - (y + 1) / h, t1 = 1 - y / h;
    const v = norm01(binsMax(specView, bw, fAt(t0), fAt(t1)));
    const li = Math.round(v * 255) * 3;
    d[y * 4] = LUT[li]; d[y * 4 + 1] = LUT[li + 1]; d[y * 4 + 2] = LUT[li + 2]; d[y * 4 + 3] = 255;
  }
  for (let x = w - step; x < w; x++) g.putImageData(sgImg, x, 0);
}

// ---------- 'wat veranderde' ----------
function drawDiff(old) {
  const { g, w, h, dpr } = prep($('cDiff'));
  const bw = ctx.sampleRate / anM.fftSize, cols = 90;
  const path = (arr) => { g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= cols; i++) { const f = fAt(i / cols); g.lineTo((i / cols) * w, h - norm01(binsMax(arr, bw, f * 0.95, f * 1.05)) * h); } g.lineTo(w, h); };
  path(old); g.fillStyle = 'rgba(' + C.linergb + ',.12)'; g.fill(); g.strokeStyle = 'rgba(' + C.linergb + ',.45)'; g.lineWidth = 1.5 * dpr; g.stroke();
  path(spec); g.fillStyle = 'rgba(' + C.accrgb + ',.28)'; g.fill(); g.strokeStyle = C.acc; g.lineWidth = 2.5 * dpr; g.stroke();
  const [a, b] = RANGES[S.range], xOf = (f) => (Math.log(f / a) / Math.log(b / a)) * w;
  if (filt.fc && filt.fc > a && filt.fc < b) {
    const x = xOf(filt.fc); g.setLineDash([4 * dpr, 3 * dpr]); g.strokeStyle = C.acc2; g.lineWidth = 1.5 * dpr;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.setLineDash([]);
    g.fillStyle = C.acc2; g.font = '600 ' + 11 * TS() * dpr + 'px system-ui, -apple-system, sans-serif'; g.textBaseline = 'top';
    const t = tx('cutoff') + ' ≈ ' + fmtHz(filt.fc), tw = g.measureText(t).width; g.fillText(t, Math.min(x + 4 * dpr, w - tw - 2 * dpr), 2 * dpr);
  }
}
function explainChange(before, after, now) {
  if (!before || !after || env.level < -70) return;
  const r = after / before; let t = '';
  if (r > 1.35) t = tx('Er komt meer hoog bij: het klinkt <b>helderder</b>. Dat doet de cutoff (filter) open draaien, of een fellere golfvorm.');
  else if (r < 0.74) t = tx('Er gaat hoog af: het klinkt <b>doffer en ronder</b>. Typisch voor de cutoff dichtdraaien.');
  if (t) { $('diffText').innerHTML = t; lastChangeAt = now; }
  else if (now - lastChangeAt > 6000) $('diffText').textContent = tx('Stabiel. Draai aan een knop en kijk hier.');
}

// ---------- knop-coach: envelope, filter, LFO ----------
// Losse metingen naast de geteste meters. Getallen zijn wat je hoort, geen knopstanden.
const envPts = []; // {t (sec, audiotijd), db}: piek over de laatste periode, zodat de golfvorm zelf niet als 'envelope' telt
const envRaw = [];
const envW = () => Math.max(6, Math.min(20, Math.ceil((lastF0 > 30 ? 1 / lastF0 : 0.02) * ctx.sampleRate / 128)));
const notes = []; let curNote = null;
function envRead() {
  if (!anEnv) return;
  const ct = ctx.currentTime, sr = ctx.sampleRate;
  let n = envCT ? Math.round((ct - envCT) * sr) : 0; envCT = ct;
  if (n <= 0) return; n = Math.min(n, envBuf.length);
  anEnv.getFloatTimeDomainData(envBuf);
  const L = envBuf.length, Q = 128;
  for (let s0 = L - n; s0 + Q <= L; s0 += Q) {
    let pk = 0; for (let i = s0; i < s0 + Q; i++) { const v = Math.abs(envBuf[i]); if (v > pk) pk = v; }
    const t = ct - (L - s0 - Q) / sr, db = pk > 1e-6 ? 20 * Math.log10(pk) : -120;
    envRaw.push(db); if (envRaw.length > envW()) envRaw.shift();
    envPts.push({ t, db: Math.max(...envRaw) }); envStep(t, envPts[envPts.length - 1].db);
  }
  while (envPts.length && ct - envPts[0].t > 4) envPts.shift();
}
function envStep(t, db) {
  const k = envPts.length - 1; let mn = db, mnT = t;
  for (let i = Math.max(0, k - 12); i < k; i++) if (envPts[i].db < mn) { mn = envPts[i].db; mnT = envPts[i].t; }
  if (curNote && db > (curNote.pk ?? -200)) { curNote.pk = db; curNote.pkT = t; }
  if (db > -50 && db > mn + 12 && (!curNote || (t - curNote.t0 > 0.04 && mnT > curNote.pkT))) { // nieuwe noot (na een dip)
    if (curNote) finishNote(curNote, false);
    curNote = { t0: t, pts: [], pk: db, pkT: t };
  }
  if (!curNote) return;
  curNote.pts.push({ t, db });
  const pk = Math.max(...curNote.pts.slice(0, 400).map((p) => p.db));
  if (db < Math.max(-75, pk - 50) && t - curNote.t0 > 0.03) { finishNote(curNote, true); curNote = null; }
  else if (t - curNote.t0 > 3) { finishNote(curNote, false); curNote = null; }
}
function finishNote(nt, ended) {
  const p = nt.pts; if (p.length < 8) return;
  let ip = 0; for (let i = 0; i < Math.min(p.length, 400); i++) if (p[i].db > p[ip].db) ip = i;
  const pk = p[ip].db;
  let i10 = 0; while (i10 < ip && p[i10].db < pk - 20) i10++;
  let i90 = i10; while (i90 < ip && p[i90].db < pk - 1) i90++;
  const attack = Math.max(0, (p[i90].t - p[i10].t) * 1000);
  // sustain: eerste stuk van 60 ms na de piek dat binnen 1,5 dB blijft
  let sus = null, iS = -1;
  for (let i = ip + 2; i < p.length; i++) {
    let j = i; while (j < p.length && p[j].t - p[i].t < 0.06) j++;
    if (j >= p.length) break;
    let lo = 1e9, hi = -1e9; for (let q = i; q <= j; q++) { lo = Math.min(lo, p[q].db); hi = Math.max(hi, p[q].db); }
    if (hi - lo < 1.5 && lo > pk - 40) { sus = (lo + hi) / 2; iS = i; break; }
    if (p[i].db < pk - 40) break;
  }
  let decay = null;
  if (sus != null && sus > pk - 1.5) { sus = pk; decay = 0; } // orgel: geen decay
  else if (sus != null) { let i = ip; while (i < iS && p[i].db > sus + 1) i++; decay = (p[i].t - p[ip].t) * 1000; }
  else { let i = ip; while (i < p.length && p[i].db > pk - 20) i++; if (i < p.length) decay = (p[i].t - p[ip].t) * 1000; }
  let release = null;
  if (sus != null) {
    let iE = p.length - 1; while (iE > iS && p[iE].db < sus - 3) iE--;
    let iR = iE; while (iR < p.length && p[iR].db > sus - 20) iR++;
    if (iR < p.length) release = (p[iR].t - p[iE].t) * 1000;
  }
  const susPct = sus == null ? 0 : Math.round(100 * Math.pow(10, (sus - pk) / 20));
  notes.push({ t: nt.t0, attack, decay, susPct, release, pts: p, ip, iS, ended });
  while (notes.length > 24) notes.shift();
}
const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
function envNow() {
  const r = notes.slice(-3); if (!r.length) return null;
  return { attack: med(r.map((n) => n.attack)), decay: med(r.map((n) => n.decay)), sus: med(r.map((n) => n.susPct)), release: med(r.map((n) => n.release)) };
}
// filter: harmonischen vergelijken met de herkende vorm. Waar ze 6 dB onder het patroon zakken = cutoff.
const filt = { fc: 0, reso: 0, open: false, hist: [] };
const centHist = [];
function filterRead(now, f0, cent) {
  if (env.level > -50 && anLfo) { // snelle helderheid (21 ms), alleen voor LFO
    anLfo.getFloatFrequencyData(lfoSpec); const bw = ctx.sampleRate / anLfo.fftSize; let sP = 0, sF = 0;
    const bands = [0, 0, 0, 0, 0, 0]; // octaafbanden 250 Hz – 16 kHz
    for (let i = 2; i < lfoSpec.length; i++) { const p = Math.pow(10, lfoSpec[i] / 10), f = i * bw; sP += p; const o = Math.floor(Math.log2(f / 250)); if (o >= 0 && o < 6) bands[o] += p; }
    if (sP > 0) centHist.push({ t: now, v: bands.map((b) => 10 * Math.log10((b + sP * 1e-6) / sP)) }); // aandeel per band in dB: volgt het filter, niet het volume
  }
  while (centHist.length && now - centHist[0].t > 4000) centHist.shift();
  if (!f0 || env.level < -55 || now - (filt.at || 0) < 150) return;
  filt.at = now;
  const bw = ctx.sampleRate / anM.fftSize, N = Math.min(150, Math.floor(15000 / f0));
  const k = shapeBest && SHAPES[shapeBest] ? shapeBest : 'saw', h = SHAPES[k].h;
  const amp = (n) => { const c = Math.round((n * f0) / bw); let m = -160; for (let i = c - 2; i <= c + 2; i++) if (spec[i] > m) m = spec[i]; return m; };
  const a1 = amp(1), dev = [];
  for (let n = 1; n <= N; n++) {
    const tv = h(n) / h(1); if (!(tv > 0.01)) continue; // ontbrekende boventonen (bijv. even bij blok) overslaan
    const m = amp(n); if (m < -95) { dev.push({ n, d: -60 }); continue; }
    dev.push({ n, d: m - a1 - 20 * Math.log10(tv) });
  }
  if (dev.length < 4) return;
  const sm = dev.map((x, i) => ({ n: x.n, d: med(dev.slice(Math.max(0, i - 2), i + 3).map((y) => y.d)) }));
  const base = med(sm.slice(0, 3).map((x) => x.d));
  let fc = 0, reso = 0, best = 0;
  for (let i = 1; i < sm.length; i++) {
    if (dev[i].d - base > best && dev[i].n * f0 > 150) { best = dev[i].d - base; reso = dev[i].n * f0; } // ruwe waarden: een smalle piek valt anders weg
    if (!fc && sm[i].d < base - 3 && (i + 1 >= sm.length || sm[i + 1].d < base - 3)) {
      const a = sm[i - 1], b = sm[i], fr = (base - 3 - a.d) / (b.d - a.d || 1);
      fc = f0 * (a.n + (b.n - a.n) * Math.max(0, Math.min(1, fr)));
    }
  }
  if (best > 6) fc = reso; // met resonantie ligt de cutoff bij de piek
  filt.hist.push({ t: now, fc: fc || 0, open: !fc, reso: best > 6 ? reso : 0 });
  while (filt.hist.length && now - filt.hist[0].t > 1200) filt.hist.shift();
  const fcs = filt.hist.filter((x) => x.fc).map((x) => x.fc / (x.reso ? 1 : 1.2)); // 1,2: gemeten afwijking bij 12 en 24 dB/oct-filters
  filt.open = fcs.length < filt.hist.length / 2; filt.fc = filt.open ? 0 : med(fcs);
  const rs = filt.hist.filter((x) => x.reso).map((x) => x.reso);
  filt.reso = rs.length > filt.hist.length / 2 ? med(rs) : 0;
}
// LFO: herhalende beweging in de helderheid die niet op het ritme van de noten valt (ongeveer 0,7 tot 6 Hz)
let lastBpmVal = 0;
function lfoNow() {
  if (centHist.length < 90) return null;
  const t0 = centHist[0].t, t1 = centHist[centHist.length - 1].t; if (t1 - t0 < 2500) return null;
  const fs = 50, n = Math.floor(((t1 - t0) / 1000) * fs); let best = null;
  for (let bnd = 0; bnd < 6; bnd++) {
    const x = new Float64Array(n); let j = 0;
    for (let i = 0; i < n; i++) { const t = t0 + (i * 1000) / fs; while (j < centHist.length - 2 && centHist[j + 1].t < t) j++; x[i] = centHist[j].v[bnd]; }
    const r = lfoBand(x, n, fs); if (r && r.depth >= 3 && (!best || r.r > best.r)) best = r; // minder dan 3 dB beweging: geen duidelijke LFO
  }
  return best;
}
function lfoBand(x, n, fs) {
  let m = 0; for (const v of x) m += v; m /= n; for (let i = 0; i < n; i++) x[i] -= m;
  let e0 = 0; for (const v of x) e0 += v * v; if (e0 / n < 0.5) return null; // beweegt nauwelijks (minder dan ±0,7 dB)
  const maxL = Math.floor(Math.min(n * 0.6, fs * 2)), r = new Float64Array(maxL + 1);
  for (let L = 1; L <= maxL; L++) { let c = 0; for (let i = 0; i + L < n; i++) c += x[i] * x[i + L]; r[L] = (c / e0) * (n / (n - L)); }
  let L0 = 1; while (L0 < maxL && r[L0] > 0) L0++; // eerst onder nul: korte ruis telt niet
  let bestR = 0, bestL = 0; const peaks = [];
  for (let L = L0 + 1; L < maxL; L++) if (r[L] > r[L - 1] && r[L] >= r[L + 1]) { peaks.push(L); if (r[L] > bestR) bestR = r[L]; }
  for (const L of peaks) if (r[L] > bestR * 0.85) { bestL = L; bestR = r[L]; break; } // kortste periode, niet een veelvoud
  if (bestR < 0.55 || !bestL || bestL < 3) return null;
  const rate = fs / bestL, rr = bestR;
  const ons = notes.slice(-8).map((q) => q.t); const iv = [];
  for (let i = 1; i < ons.length; i++) iv.push(ons[i] - ons[i - 1]);
  const ni = med(iv);
  if (ni) { const ratio = (1 / rate) / ni; if (Math.abs(ratio - Math.round(ratio)) < 0.12 && Math.round(ratio) >= 1) return null; } // dat zijn de noten zelf
  if (melodyPeriodic(1 / rate)) return null; // de baslijn herhaalt zich, geen LFO
  const v = Array.from(x).sort((a, b) => a - b), depth = (v[Math.floor(n * 0.9)] - v[Math.floor(n * 0.1)]) / 2;
  return { rate, depth, r: rr, sync: syncName(rate) };
}
function melodyPeriodic(per) {
  const pts = track.slice(-40).map((p) => p.m); // 4 s, elke 100 ms
  const v = pts.filter((m) => m != null); if (v.length < 20) return false;
  const mean = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  if (sd < 0.5) return false; // vaste toon
  const L = Math.round(per * 10); if (L < 1 || L > 30) return false;
  let c = 0, e = 0, k = 0;
  for (let i = 0; i + L < pts.length; i++) if (pts[i] != null && pts[i + L] != null) { c += (pts[i] - mean) * (pts[i + L] - mean); k++; }
  for (const m of v) e += (m - mean) ** 2;
  return k > 8 && (c / k) / (e / v.length) > 0.5;
}
function syncName(rate) {
  if (!lastBpmVal) return '';
  const q = lastBpmVal / 60, r = rate / q;
  const opts = [[0.25, tx('1 maat')], [0.5, '1/2'], [1, '1/4'], [1.5, tx('1/4 triool')], [2, '1/8'], [3, tx('1/8 triool')], [4, '1/16']];
  for (const [v, nm] of opts) if (Math.abs(r / v - 1) < 0.06) return tx('{n} bij {b} BPM', { n: nm, b: lastBpmVal });
  return '';
}
function coachParams() { const e = envNow(), l = lfoNow(); return { e, fc: filt.open ? 'open' : filt.fc, reso: filt.reso, lfo: l, shape: shapeBest, cent: smooth.cent }; }
const coachLog = [];
const ms = (v) => (v >= 1000 ? (v / 1000).toFixed(1).replace('.', DEC) + ' s' : Math.round(v) + ' ms');
function coachSay(now, head, body) {
  $('diffText').innerHTML = '<b>' + head + '</b> ' + body; lastChangeAt = now;
  if (!coachLog.length || coachLog[0].head !== head || now - coachLog[0].t > 4000) coachLog.unshift({ t: now, head, body });
  else coachLog[0] = { t: now, head, body };
  while (coachLog.length > 4) coachLog.pop();
}
function coach(now, old) {
  if (env.level < -70) return;
  const a = old.p, b = coachParams(); if (!a) return;
  const ea = a.e, eb = b.e;
  if (ea && eb && ea.decay != null && eb.decay != null && Math.abs(eb.decay - ea.decay) > Math.max(30, ea.decay * 0.3))
    return coachSay(now, tx('Je draaide aan Decay:'), ms(ea.decay) + ' → ' + ms(eb.decay) + '. ' + (eb.decay < ea.decay ? tx('De noot is korter en strakker, goed voor een plukkende bas.') : tx('De noot klinkt langer door, voller en zachter.')));
  if (ea && eb && ea.attack != null && eb.attack != null && Math.abs(eb.attack - ea.attack) > Math.max(10, ea.attack))
    return coachSay(now, eb.attack > ea.attack ? tx('Attack langer:') : tx('Attack korter:'), ms(ea.attack) + ' → ' + ms(eb.attack) + '. ' + (eb.attack > ea.attack ? tx('Zachter begin, de noot zwelt aan.') : tx('Harder begin, meer klik.')));
  if (ea && eb && Math.abs((eb.sus || 0) - (ea.sus || 0)) > 15)
    return coachSay(now, eb.sus > ea.sus ? tx('Sustain omhoog:') : tx('Sustain omlaag:'), (ea.sus || 0) + '% → ' + (eb.sus || 0) + '%. ' + (eb.sus > ea.sus ? tx('De noot blijft langer op volume.') : tx('De noot zakt na de aanslag verder weg.')));
  const fa = a.fc === 'open' ? 16000 : a.fc, fb = b.fc === 'open' ? 16000 : b.fc;
  if (fa && fb && Math.abs(Math.log2(fb / fa)) > 0.5)
    return coachSay(now, fb > fa ? tx('Filter open:') : tx('Filter dicht:'), (a.fc === 'open' ? tx('open') : fmtHz(fa)) + ' → ' + (b.fc === 'open' ? tx('open') : fmtHz(fb)) + '. ' + (fb > fa ? tx('Er komt meer hoog bij, het klinkt helderder.') : tx('Er gaat hoog af, het klinkt doffer en ronder.')));
  if (!a.reso !== !b.reso)
    return coachSay(now, b.reso ? tx('Resonantie omhoog:') : tx('Resonantie weg:'), b.reso ? tx('piek bij {f}. Dat geeft het fluitende "acid"-randje.', { f: fmtHz(b.reso) }) : tx('de piek bij het filter is weg, het klinkt gladder.'));
  if (!a.lfo && b.lfo) return coachSay(now, tx('LFO op het filter:'), b.lfo.rate.toFixed(1).replace('.', DEC) + ' Hz' + (b.lfo.sync ? ' (≈ ' + b.lfo.sync + ')' : '') + '. ' + tx('De klank beweegt ritmisch van dof naar helder.'));
  if (a.lfo && !b.lfo) return coachSay(now, tx('LFO uit:'), tx('de klank staat weer stil.'));
  if (a.shape && b.shape && a.shape !== b.shape) return coachSay(now, tx('Golfvorm:'), SHAPES[a.shape].name + ' → ' + SHAPES[b.shape].name + '. ' + SHAPES[b.shape].say);
  explainChange(a.cent, b.cent, now);
}
function coachLogRender(now) {
  const el = $('coachLog'); if (!el || !vis('change')) return;
  if (now - (el.at || 0) < 500) return; el.at = now;
  const ago = (t) => { const s = Math.round((now - t) / 1000); return s < 3 ? tx('zojuist') : s < 60 ? s + ' s' : Math.round(s / 60) + ' min'; };
  el.innerHTML = coachLog.slice(1, 4).map((x) => '<li><span>' + ago(x.t) + '</span> ' + x.head + ' ' + x.body.split('. ')[0] + '</li>').join('');
  const e = envNow(), l = lfoNow(), parts = [];
  if (e) parts.push('A ' + ms(e.attack || 0), 'D ' + (e.decay == null ? '–' : ms(e.decay)), 'S ' + (e.sus || 0) + '%', 'R ' + (e.release == null ? '–' : ms(e.release)));
  parts.push('filter ' + (filt.open ? 'open' : filt.fc ? '≈ ' + fmtHz(filt.fc) : '–') + (filt.reso ? SEP + 'reso' : ''));
  if (l) parts.push('LFO ' + l.rate.toFixed(1).replace('.', DEC) + ' Hz');
  $('coachNums').textContent = parts.join(SEP);
}
function drawEnv() {
  const c = $('cEnv'); if (!c || !c.offsetParent) return;
  const { g, w, h, dpr } = prep(c); const nt = notes[notes.length - 1];
  g.font = '600 ' + 11 * TS() * dpr + 'px system-ui, -apple-system, sans-serif'; g.textBaseline = 'top';
  if (!nt) { g.fillStyle = C.mute; g.fillText(tx('Speel een noot…'), 4 * dpr, 4 * dpr); return; }
  const p = nt.pts, pk = p[nt.ip].db, T = Math.min(1.5, p[p.length - 1].t - p[0].t) || 0.1;
  const X = (t) => ((t - p[0].t) / T) * w, Y = (db) => h - Math.max(0, Math.min(1, (db - (pk - 45)) / 45)) * (h - 16 * dpr);
  g.beginPath(); g.moveTo(0, h); p.forEach((q) => { if (q.t - p[0].t <= T) g.lineTo(X(q.t), Y(q.db)); }); g.lineTo(X(Math.min(p[p.length - 1].t, p[0].t + T)), h);
  g.fillStyle = 'rgba(' + C.accrgb + ',.18)'; g.fill();
  g.beginPath(); p.forEach((q, i) => { if (q.t - p[0].t <= T) (i ? g.lineTo(X(q.t), Y(q.db)) : g.moveTo(X(q.t), Y(q.db))); });
  g.strokeStyle = C.acc; g.lineWidth = 2 * dpr * LW(); g.stroke();
  g.fillStyle = C.acc2; let lastX = -1e9; const mk = (t, l) => { const x = X(t); if (x >= 0 && x < w - 8 * dpr && x - lastX > 12 * dpr) { g.fillText(l, x + 2 * dpr, 2 * dpr); lastX = x; } };
  mk(p[0].t, 'A'); mk(p[nt.ip].t, 'D'); if (nt.iS > 0) mk(p[nt.iS].t, 'S');
}

// ---------- beat ----------
function drawLanes(now) {
  const { g, w, h, dpr } = prep($('cLanes'));
  const rows = [['low', 'Kick', C.acc], ['mid', 'Clap', C.acc2], ['high', 'Hats', C.purple]];
  const lw = 54 * dpr, rh = h / 3;
  g.font = '600 ' + 13 * TS() * dpr + 'px system-ui, -apple-system, sans-serif'; g.textBaseline = 'middle';
  rows.forEach(([k, name, col], r) => {
    const y = r * rh + rh / 2;
    g.fillStyle = C.ink; g.fillText(name, 0, y);
    g.strokeStyle = 'rgba(' + C.linergb + ',.14)'; g.lineWidth = dpr; g.beginPath(); g.moveTo(lw, y); g.lineTo(w, y); g.stroke();
    g.fillStyle = col;
    hits.filter((x) => x.k === k).forEach((x) => {
      const xp = lw + (1 - (now - x.t) / 4000) * (w - lw);
      const bh = Math.min(rh * 0.8, rh * 0.35 + Math.min(1, x.v * 40) * rh * 0.45);
      rr(g, xp - 5 * dpr, y - bh / 2, 10 * dpr, bh, 4 * dpr);
    });
  });
}
const kickHist = [];
function drawKick() {
  const c = $('cKick');
  if (!kickHist.length) { const { g, h, dpr } = prep(c); g.fillStyle = C.mute; g.font = 13 * dpr + 'px system-ui, -apple-system, sans-serif'; g.fillText(tx('Wacht op een kick…'), 8 * dpr, h / 2); return; }
  if (!frozen) kickLive.forEach(kickLiveDraw);
  drawStack(c, kickHist, 16);
}

// ---------- meetwaarden ----------
function centroid() {
  const bw = ctx.sampleRate / anM.fftSize; let s = 0, m = 0;
  for (let i = 2; i < specLin.length; i++) { const p = specLin[i] * specLin[i]; s += p * i * bw; m += p; }
  return m > 1e-9 ? s / m : 0;
}
function resonance() {
  const bw = ctx.sampleRate / anM.fftSize; let best = 0, at = 0;
  for (let i = Math.floor(150 / bw); i < Math.floor(8000 / bw); i++) {
    const k = Math.max(3, Math.round(i * 0.15)), d = spec[i] - (spec[i - k] + spec[i + k]) / 2;
    if (d > best && spec[i] > -60) { best = d; at = i * bw; }
  }
  return best > 12 ? at : 0;
}
function setPeak(el, sub) {
  if (!isFinite(peakHold)) { el.textContent = tx('stil'); el.className = ''; return; }
  el.textContent = peakHold.toFixed(1).replace('.', DEC) + ' dB';
  el.className = peakHold > -1 ? 'bad' : peakHold > -6 ? 'warn' : '';
  if (sub) sub.textContent = performance.now() - clipAt < 2500 ? tx('clipping: zachter zetten') : peakHold > -1 ? tx('bijna 0 dB') : tx('goed niveau');
}

let smooth = { f0: 0, cent: 0 }, lastF0 = 0, lastPitchAt = 0, pitchClarity = 0;
function updateSynth(now) {
  if (now - lastPitchAt > 100) { lastF0 = pitch(tdW, ctx.sampleRate); lastPitchAt = now; trackPush(now); if (view === 'synth') rootFromTrack(now); } // geteste manier: zelfde tijdvenster als de boventonen-meting
  const f0 = lastF0;
  if (f0) smooth.f0 = smooth.f0 && Math.abs(f0 / smooth.f0 - 1) < 0.03 ? smooth.f0 * 0.7 + f0 * 0.3 : f0;
  const c = centroid(); smooth.cent = smooth.cent ? smooth.cent * 0.85 + c * 0.15 : c;
  const res = resonance(), sel = abSel();

  if (vis('wave')) drawWave(smooth.f0, now); // laatst bekende toon bepaalt de breedte van het venster
  updateShape(f0 ? smooth.f0 : 0, now); // altijd: A/B gebruikt de herkende vorm
  if (vis('ptrack')) drawTrack(now);
  if (vis('sgram')) drawSgram();
  if (vis('spec')) drawSpec(res, sel ? sel.spec : null);

  if (f0) {
    const n = noteOf(smooth.f0), sign = n.cents > 0 ? '+' : '';
    $('tNote').innerHTML = n.name + '<em class="' + (Math.abs(n.cents) < 10 ? 'ok' : 'warn') + '">' + sign + n.cents + ' ct</em>';
    $('tNoteSub').textContent = fmtHz(smooth.f0) + ', ' + (Math.abs(n.cents) < 10 ? tx('zuiver') : tx('iets ernaast'));
    $('noteSmall').textContent = n.name + SEP + fmtHz(smooth.f0) + (shapeBest ? SEP + shapeShort : '');
  }
  if (smooth.cent && env.level > -70) {
    $('tBright').textContent = fmtHz(smooth.cent);
    $('tBrightSub').textContent = brightWord(smooth.cent);
  }
  $('centSmall').textContent = res ? tx('resonantie') + ' ≈ ' + fmtHz(res) : '';
  if (env.decayMs) $('tDecay').textContent = env.decayMs >= 3000 ? 'lang' : Math.round(env.decayMs) + ' ms';
  setPeak($('tPeak'), $('tPeakSub'));

  envRead(); filterRead(now, f0 ? smooth.f0 : 0, c);
  if (!specOld || now - specOldAt > 2000) {
    if (specOld) coach(now, specOld);
    specOld = { s: spec.slice(), cent: smooth.cent, p: coachParams() }; specOldAt = now;
  }
  if (vis('change')) { drawDiff(specOld.s); drawEnv(); }
  coachLogRender(now);
  if (view === 'ab') updateAB(now);
}
const brightWord = (c) => tx(c < 400 ? 'dof en rond' : c < 1500 ? 'warm' : c < 4000 ? 'helder' : 'scherp');

// ---------- swing ----------
// Hats worden per sample gemeten (los hoogdoorlaat-pad). Swing = hoe lang de eerste 16e duurt t.o.v. het paar:
// 50% = recht, 58–62% = UK garage, 67% = triool. Werkt als er hats op de 16e noten vallen.
const swingVals = []; let lastHatScan = 0, swingInfo = '';
function scanHats(now) {
  anHat.getFloatTimeDomainData(hatBuf);
  const sr = ctx.sampleRate, blk = Math.round(sr / 1000), n = hatBuf.length;
  let mx = 0; for (let i = 0; i < n; i++) { const v = Math.abs(hatBuf[i]); if (v > mx) mx = v; }
  if (mx < 0.01) return;
  const thr = mx * 0.3, on = []; let lastOn = -1e9, prevPk = 0;
  for (let b = 0; b + blk <= n; b += blk) {
    let pk = 0, at = b; for (let i = b; i < b + blk; i++) { const v = Math.abs(hatBuf[i]); if (v > pk) pk = v; }
    if (pk > thr && pk > prevPk * 3 + 1e-4 && b - lastOn > sr * 0.04) {
      for (let i = b; i < b + blk; i++) if (Math.abs(hatBuf[i]) > pk * 0.3) { at = i; break; }
      on.push(at / sr); lastOn = b;
    }
    prevPk = prevPk * 0.8 + pk * 0.2;
  }
  const bp = bpm(); if (!bp || on.length < 3) { swingInfo = bp ? '' : 'tempo'; return; }
  const s16 = 60 / bp / 4; let used = 0;
  for (let i = 0; i + 2 < on.length; i++) {
    const a = on[i + 1] - on[i], b = on[i + 2] - on[i + 1], sum = a + b;
    for (const span of [2, 4]) { // 16e-swing of 8e-swing
      if (Math.abs(sum - span * s16) < 0.12 * span * s16) { swingVals.push({ t: now, v: Math.max(a, b) / sum }); used++; break; }
    }
  }
  swingInfo = used ? '' : 'offbeat';
}
function swingNow(now) {
  while (swingVals.length && now - swingVals[0].t > 4000) swingVals.shift();
  if (swingVals.length < 4) return 0;
  const v = swingVals.map((x) => x.v).sort((a, b) => a - b);
  return v[v.length >> 1] * 100;
}
const swingWord = (p) => tx(p < 53 ? 'recht' : p < 57 ? 'licht swingend' : p < 64 ? 'garage-gevoel' : 'triool-gevoel');
function kickNote() {
  if (!kickHzList.length) return null;
  const v = kickHzList.slice().sort((a, b) => a - b), f = v[v.length >> 1];
  const m = 69 + 12 * Math.log2(f / S.a4), r = Math.round(m);
  return { f, m: r, name: nn(r), cents: Math.round((m - r) * 100) };
}
let synthRoot = null; // grondtoon die de synth het laatst speelde (in Synth)
function rootFromTrack(now) {
  const runs = trackRuns(); if (runs.length < 3) return;
  const cnt = new Array(12).fill(0); runs.forEach((m) => cnt[(m + 1200) % 12]++);
  const pc = cnt.indexOf(Math.max(...cnt)); synthRoot = { pc, t: now };
}
// kick t.o.v. de grondtoon van de synth: { none } of { d } in halve tonen (0 = past, 7 = kwint, anders −6…+6)
function kickRel(k, now) {
  if (!synthRoot || now - synthRoot.t > 15 * 60000) return { none: true };
  const names = S.names === 'flat' ? NOTES_F : NOTES_S;
  let d = ((k.m - synthRoot.pc) % 12 + 12) % 12;
  if (d !== 0 && d !== 7 && d > 6) d -= 12;
  return { d, root: names[synthRoot.pc] };
}
function kickMatch(k, now) {
  const m = kickRel(k, now), d = m.d, root = m.root;
  if (m.none) return tx('Speel eerst je baslijn in Synth: dan zie je of de kick erbij past.');
  if (d === 0) return tx('Grondtoon synth {r}: kick past', { r: root });
  if (d === 7) return tx('Grondtoon synth {r}: kick op de kwint', { r: root });
  return tx(Math.abs(d) === 1 ? (d > 0 ? 'Grondtoon synth {r}: kick 1 halve toon te hoog' : 'Grondtoon synth {r}: kick 1 halve toon te laag') : (d > 0 ? 'Grondtoon synth {r}: kick {n} halve tonen te hoog' : 'Grondtoon synth {r}: kick {n} halve tonen te laag'), { r: root, n: Math.abs(d) });
}
function drawGroove(now, sw, k) {
  const { g, w, h, dpr } = prep($('cGroove'));
  const big = $('cGroove').closest('.panel').classList.contains('big') || S.layout === 'list';
  const f = (px, wt) => (wt || 600) + ' ' + px * TS() * dpr + 'px ' + (wt === 700 ? 'ui-monospace, Menlo, monospace' : 'system-ui, -apple-system, sans-serif') + ', sans-serif';
  if (!big && h < 100 * dpr * TS()) { // weinig ruimte (klein scherm): swing en kick naast elkaar, stembalk eronder
    const y1 = h * 0.34, ty = h * 0.74, x0 = 8 * dpr, x1 = w - 8 * dpr, mid = (x0 + x1) / 2;
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.ink; g.font = f(17, 700);
    g.fillText(sw ? Math.round(sw) + '%' : '–', x0, y1);
    g.textAlign = 'right'; g.font = f(13, 700); g.fillStyle = k ? C.ink : C.mute;
    g.fillText(k ? k.name + ' ' + (k.cents > 0 ? '+' : k.cents < 0 ? '−' : '±') + Math.abs(k.cents) + ' ct' : tx('kick…'), x1, y1);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(' + C.linergb + ',.16)'; g.lineWidth = 6 * dpr; g.beginPath(); g.moveTo(x0, ty); g.lineTo(x1, ty); g.stroke();
    g.lineWidth = 1.5 * dpr; g.strokeStyle = C.acc2; g.beginPath(); g.moveTo(mid, ty - 8 * dpr); g.lineTo(mid, ty + 8 * dpr); g.stroke();
    if (k) { const x = mid + (Math.max(-50, Math.min(50, k.cents)) / 50) * (x1 - mid); g.fillStyle = Math.abs(k.cents) <= 10 ? C.acc2 : C.acc; g.beginPath(); g.arc(x, ty, 7 * dpr, 0, 7); g.fill(); }
    return;
  }
  const tH = (big ? 84 : 50) * dpr * TS(), gh = h - tH, cx = w / 2, r = Math.max(10, Math.min(w * 0.4, gh - (big ? 66 : 36) * dpr * TS())), cy = (big ? 22 : 8) * dpr + r;
  const ang = (p) => Math.PI * (1 - (Math.max(50, Math.min(75, p)) - 50) / 25);
  g.lineCap = 'round'; g.lineWidth = Math.max(6, r * 0.11);
  [[50, 55.5, 'rgba(' + C.linergb + ',.16)'], [55.5, 64, C.acc], [64, 75, 'rgba(' + C.linergb + ',.16)']].forEach(([a, b, col]) => {
    g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, -ang(a) + 0.001, -ang(b), false); g.stroke();
  });
  g.fillStyle = C.mute; g.font = f(11); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (big) [[50, tx('recht')], [58, tx('garage')], [67, tx('triool')]].forEach(([p, t]) => { const a = ang(p); g.fillText(t, cx + (r + 22 * dpr) * Math.cos(a), cy - (r + 16 * dpr) * Math.sin(a)); });
  if (sw) {
    const a = ang(sw); g.strokeStyle = C.ink; g.lineWidth = 3.5 * dpr;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r * 0.8 * Math.cos(a), cy - r * 0.8 * Math.sin(a)); g.stroke();
  }
  g.fillStyle = C.ink; g.beginPath(); g.arc(cx, cy, 5 * dpr, 0, 7); g.fill();
  const noSwTxt = swingInfo === 'offbeat' ? (big ? tx('zet hats op de 16e om swing te zien') : tx('hats op 16e nodig')) : '';
  if (!big && !sw && noSwTxt) { g.font = f(12); g.fillStyle = C.mute; g.fillText(noSwTxt, cx, cy + 20 * dpr * TS()); } // klein: uitleg op de plek van het getal, niet over de kick-regel
  else { g.font = f(big ? 24 : 17, 700); g.fillText(sw ? Math.round(sw) + '%' : '–', cx, cy + (big ? 24 : 20) * dpr * TS()); }
  if (big) { g.font = f(12); g.fillStyle = C.mute;
    g.fillText(sw ? swingWord(sw) : swingInfo === 'offbeat' ? (big ? tx('zet hats op de 16e om swing te zien') : tx('hats op 16e nodig')) : big ? tx('wacht op hats…') : '', cx, cy + 46 * dpr * TS()); }
  // kick-stemming
  const ty = gh + 36 * dpr * TS(), x0 = 12 * dpr, x1 = w - 12 * dpr, mid = (x0 + x1) / 2;
  g.strokeStyle = 'rgba(' + C.linergb + ',.16)'; g.lineWidth = 6 * dpr; g.beginPath(); g.moveTo(x0, ty); g.lineTo(x1, ty); g.stroke();
  g.lineWidth = 1.5 * dpr;
  for (let c = -50; c <= 50; c += 10) { const x = mid + (c / 50) * (x1 - mid); g.strokeStyle = c ? C.mute : C.acc2; g.beginPath(); g.moveTo(x, ty - (c ? 6 : 10) * dpr); g.lineTo(x, ty + (c ? 6 : 10) * dpr); g.stroke(); }
  const kTxt = k ? k.name + '  ' + (k.cents > 0 ? '+' : k.cents < 0 ? '−' : '±') + Math.abs(k.cents) + ' cent' : tx('wacht op een kick…');
  g.font = f(13, 700); const kW = g.measureText(kTxt).width; g.font = f(12);
  g.textAlign = 'left'; g.fillStyle = C.mute;
  if (g.measureText('Kick').width + kW + 10 * dpr < x1 - x0) g.fillText('Kick', x0, ty - 20 * dpr); // alleen als het naast de waarde past
  if (k) {
    const x = mid + (Math.max(-50, Math.min(50, k.cents)) / 50) * (x1 - mid);
    g.fillStyle = Math.abs(k.cents) <= 10 ? C.acc2 : C.acc; g.beginPath(); g.arc(x, ty, 8 * dpr, 0, 7); g.fill();
    g.textAlign = 'right'; g.fillStyle = C.ink; g.font = f(13, 700);
    g.fillText(kTxt, x1, ty - 20 * dpr);
    if (big) { g.textAlign = 'center'; g.fillStyle = C.mute; g.font = f(12); g.fillText(kickMatch(k, now), mid, ty + 26 * dpr); }
  } else { g.textAlign = 'right'; g.fillText(kTxt, x1, ty - 20 * dpr); }
}

function updateBeat(now) {
  if (now - lastHatScan > 250) { lastHatScan = now; scanHats(now); }
  const sw = swingNow(now), k = kickNote();
  if (vis('groove')) drawGroove(now, sw, k);
  $('bSwing').textContent = sw ? Math.round(sw) + '%' : '–';
  $('bNote').textContent = k ? k.name : '–';
  if (vis('lanes')) drawLanes(now);
  if (vis('kick')) drawKick();
  const b = bpm(); $('bBpm').textContent = b || '–'; if (b) lastBpmVal = b;
  $('bDecay').textContent = kickShot ? 'decay ' + kickDecay + ' ms' : '–';
  setPeak($('bPeak'));
  const m = (v) => Math.max(0, Math.min(100, ((20 * Math.log10(v || 1e-9) + 90) / 70) * 100)) + '%';
  $('mLow').style.width = m(bands.low.now); $('mMid').style.width = m(bands.mid.now); $('mHigh').style.width = m(bands.high.now);
}

let lastFrame = 0, frameDt = 16.7;
function loop() {
  const now = performance.now();
  if (now - lastFrame >= 12) { // 120 Hz-scherm: elk tweede beeld, zodat alles even snel loopt als getest (60 per sec) en de batterij spaart
    frameDt = Math.min(100, now - lastFrame); lastFrame = now; perfTick(now, frameDt);
    if (!frozen) { analyse(now); view === 'beat' ? updateBeat(now) : updateSynth(now); }
  }
  raf = requestAnimationFrame(loop);
}

// ---------- ?perf: meter om de snelheid op je eigen toestel te zien ----------
if (/[?&]perf\b/.test(location.search)) {
  const el = document.createElement('div'); el.id = 'perfBox';
  el.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top) + 6px);z-index:99;font:11px/1.35 ui-monospace,monospace;background:rgba(0,0,0,.75);color:#7CFC9A;padding:5px 7px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(el);
  let n = 0, worst = 0, t0 = performance.now(), last = t0;
  const tick = (t) => { const d = t - last; last = t; n++; worst = Math.max(worst, d); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  setInterval(() => {
    const t = performance.now(), fps = Math.round((n * 1000) / (t - t0)); n = 0; t0 = t;
    let lat = '-';
    if (ctx) { const tr = stream && stream.getAudioTracks()[0], s = tr && tr.getSettings ? tr.getSettings() : {};
      const ms = ((ctx.baseLatency || 0) + (s.latency || 0)) * 1000; lat = ms ? Math.round(ms) + ' ms' : '-'; }
    el.textContent = 'scherm ' + fps + ' fps (traagste ' + Math.round(worst) + ' ms)\napp ' + Math.round(1000 / PERF.avg) + ' fps' + (PERF.lite ? ' · licht' : '') + ' · ' + DPR() + 'x\ningang ' + lat + (ctx ? ' · ' + ctx.sampleRate + ' Hz' : '');
    worst = 0;
  }, 1000);
}

// ---------- intro: bewegend voorbeeld op het startscherm ----------
function introAnim() {
  const c = $('cIntro'); if (!c) return;
  const SH = [[tx('Zaag'), (t) => 1 - 2 * (t % 1)], [tx('Blok'), (t) => (t % 1 < 0.5 ? 0.8 : -0.8)], [tx('Puls') + ' 25%', (t) => (t % 1 < 0.25 ? 0.8 : -0.8)], [tx('Driehoek'), (t) => 1 - 4 * Math.abs(((t + 0.25) % 1) - 0.5)], [tx('Sinus'), (t) => Math.sin(2 * Math.PI * t)]];
  const hist = []; let last = 0;
  const frame = (now) => {
    if ($('connect').hidden) return; // stopt vanzelf na Start
    requestAnimationFrame(frame);
    if (now - last < 33) return; last = now;
    const { g, w, h, dpr } = prep(c), T = now / 1000, idx = Math.floor(T / 2.4) % SH.length, m = Math.min(1, (T % 2.4) / 0.8);
    const a = SH[(idx + SH.length - 1) % SH.length][1], b = SH[idx][1];
    $('introChip').textContent = SH[idx][0];
    const pts = []; for (let i = 0; i <= 120; i++) { const t = (i / 120) * 2; pts.push((1 - m) * a(t) + m * b(t)); }
    if (hist.length === 0 || now - (hist.lastAt || 0) > 140) { hist.unshift(pts); hist.lastAt = now; if (hist.length > 7) hist.pop(); }
    const draw = (p, y0, alpha, lw, col) => { g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath();
      p.forEach((v, i) => { const x = 12 * dpr + (i / 120) * (w - 24 * dpr), y = y0 - v * h * 0.24; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    for (let k = hist.length - 1; k >= 1; k--) draw(hist[k], h * 0.56 - k * 7 * dpr, 0.1 + (hist.length - k) * 0.06, 1.2 * dpr, C.mute);
    draw(pts, h * 0.56, 1, 3 * dpr, C.acc); g.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
}

// ---------- rondleiding (4 stappen) ----------
const TOUR = [
  [() => document.querySelector('.panel.big'), tx('Het grote beeld toont je geluid live. Tik om een waarde te lezen, knijp om te zoomen.')],
  [() => document.querySelector('.panel.small'), tx('Tik een klein beeld om het groot te maken. Met het rastericoon kies je een ander beeld.')],
  [() => $('tabs'), tx('Synth voor je klank, Beat voor je drumcomputer (tempo, swing, kick), A/B om klanken te vergelijken.')],
  [() => $('dock'), tx('Stilzetten: terugkijken (30 sec) en een beeld bewaren. De rode knop neemt op. Je opnames en klanken vind je rechts.')],
  [() => { const b = $('groot'); if (b.hidden || b.classList.contains('held')) return null; try { localStorage.setItem('ss-jamhint', '1'); } catch (e) {} return b; }, tx('Jam: grote cijfers en het grote beeld. Handig als je telefoon verderop staat en je aan de knoppen draait.')],
  [() => (demoNodes ? $('showRecs') : null), tx('Onder Bewaard staat een voorbeeld-opname. Tik op Analyseer: dan zie je wat de app van een opname maakt.')],
];
let tourI = 0;
function startTour() { if ($('stage').hidden) return; $('tour').hidden = false; tourGo(0); }
function endTour() { $('tour').hidden = true; try { localStorage.setItem('ss-tour', '1'); } catch (e) {} }
function tourGo(i) {
  if (i >= TOUR.length) { S.explain = false; save(); applySettings(); return endTour(); } // uitleg gezien: rustiger scherm (weer aan te zetten in Instellingen)
  tourI = i; const el = TOUR[i][0](); if (!el) return tourGo(i + 1);
  let r = el.getBoundingClientRect(); const pad = 6;
  if (el.id === 'dock') { const btns = [...el.querySelectorAll('button')].map((b) => b.getBoundingClientRect()); r = { left: Math.min(...btns.map((b) => b.left)), top: Math.min(...btns.map((b) => b.top)), right: Math.max(...btns.map((b) => b.right)), bottom: Math.max(...btns.map((b) => b.bottom)) }; }
  Object.assign($('tourHole').style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.right - r.left + pad * 2 + 'px', height: r.bottom - r.top + pad * 2 + 'px' });
  $('tourText').textContent = TOUR[i][1];
  $('tourStep').textContent = tx('{i} van {n}', { i: i + 1, n: TOUR.length });
  $('tourNext').textContent = i === TOUR.length - 1 ? tx('Klaar') : tx('Volgende');
  const bub = $('tourBub'), bh = bub.offsetHeight || 120, below = r.bottom + pad + 12;
  bub.style.top = (below + bh < innerHeight - 8 ? below : Math.max(8, r.top - pad - 12 - bh)) + 'px';
  $('tourNext').focus();
}

// ---------- golfvorm herkennen ----------
// Elke basisvorm heeft een eigen patroon van boventonen:
// sinus: geen · driehoek: alleen oneven, zakt snel (1/n²) · blok: alleen oneven (1/n)
// zaag: alle (1/n) · puls (25%): alle, maar elke 4e valt weg.
const SHAPES = {
  sine: { name: tx('Sinus'), h: (n) => (n === 1 ? 1 : 0), say: tx('Zuiver, geen boventonen. Zacht en rond, zoals een sub-bas.'), f: (t) => Math.sin(2 * Math.PI * t) },
  triangle: { name: tx('Driehoek'), h: (n) => (n % 2 ? 1 / (n * n) : 0), say: tx('Weinig boventonen, alleen oneven. Zacht, een beetje fluitachtig.'), f: (t) => 1 - 4 * Math.abs(((t + 0.25) % 1) - 0.5) },
  square: { name: tx('Blok'), h: (n) => (n % 2 ? 1 / n : 0), say: tx('Alleen oneven boventonen. Hol en houterig, klassiek voor bas en lead.'), f: (t) => (t % 1 < 0.5 ? 1 : -1) },
  pulse: { name: tx('Puls') + ' 25%', h: (n) => Math.abs(Math.sin(Math.PI * n * 0.25)) / n, say: tx('Puls van 25%: elke 4e boventoon valt weg. Dunner en nasaler dan een blok. Draai aan PW om te schuiven.'), f: (t) => (t % 1 < 0.25 ? 1 : -1) },
  saw: { name: tx('Zaag'), h: (n) => 1 / n, say: tx('Alle boventonen. Fel en vol: de basis van veel techno-bassen en pads.'), f: (t) => 1 - 2 * (t % 1) },
  // extra vormen: alleen in de tweede stap, zodat de geteste basisherkenning niet verandert
  p33: { x: 1, name: tx('Puls') + ' 33%', h: pw(0.33), say: tx('Puls van 33%: elke 3e boventoon valt weg. Net iets dunner dan een blok.') },
  p16: { x: 1, name: tx('Puls') + ' 16%', h: pw(0.16), say: tx('Smalle puls (16%): rond de 6e boventoon wordt het stil. Dun en nasaal.') },
  p12: { x: 1, name: tx('Puls') + ' 12%', h: pw(0.12), say: tx('Heel smalle puls (12%): rond de 8e boventoon wordt het stil. Dun, bijna zoemend.') },
  s12: { x: 1, name: 'Sine 1,2', h: (n) => [0, 1, 0.5][n] || 0, say: tx('Sinus plus zijn octaaf. Zacht, maar voller dan een sinus. Een beetje orgel.') },
  s135: { x: 1, name: 'Sine 1,3,5', h: (n) => [0, 1, 0, 1 / 3, 0, 1 / 5][n] || 0, say: tx('Sinus met de 3e en 5e boventoon. Klinkt als een zacht, rond blok.') },
};
function pw(d) { return (n) => Math.abs(Math.sin(Math.PI * n * d)) / (n * Math.sin(Math.PI * d)); }
const PW_KEYS = { square: '50', p33: '33', pulse: '25', p16: '16', p12: '12' };
const HN = 10;
let shapeSmooth = null, shapeAt = 0, shapeBest = null, shapeShort = '';

function harmonics(f0) {
  const bw = ctx.sampleRate / anFine.fftSize, out = [];
  for (let n = 1; n <= HN; n++) {
    const c = Math.round((n * f0) / bw);
    let m = -160; for (let i = c - 2; i <= c + 2; i++) if (specFine[i] > m) m = specFine[i];
    out.push(m);
  }
  return out.map((d) => Math.max(-50, d - out[0]));
}
function matchShape(rel) {
  const toDb = (v) => (v > 0 ? Math.max(-50, 20 * Math.log10(v)) : -50);
  const res = [];
  for (const k in SHAPES) {
    if (SHAPES[k].x) continue;
    let err = 0, wsum = 0;
    for (let n = 2; n <= 7; n++) {
      const w = 1 / (n - 1), d = Math.abs(Math.max(rel[n - 1], -40) - Math.max(toDb(SHAPES[k].h(n)), -40));
      err += w * d; wsum += w;
    }
    res.push({ k, err: err / wsum });
  }
  res.sort((a, b) => a.err - b.err);
  const conf = Math.max(0, Math.min(1, 1 - res[0].err / 14)) * Math.min(1, 0.5 + (res[1].err - res[0].err) / 10);
  return { k: res[0].k, conf };
}
// tweede stap: pulsbreedte, Sine 1,2 en Sine 1,3,5 (vergelijkt boventoon 2 t/m 9, genormaliseerd)
function shapeErr(rel, k) {
  const h = SHAPES[k].h, h1 = h(1) || 1;
  let err = 0, wsum = 0;
  for (let n = 2; n <= 9; n++) {
    const v = h(n) / h1, w = 1 / (n - 1);
    err += w * Math.abs(Math.max(rel[n - 1], -40) - Math.max(v > 0 ? 20 * Math.log10(v) : -50, -40)); wsum += w;
  }
  return err / wsum;
}
function refineShape(rel, k) {
  const quiet = (list) => list.every((n) => rel[n - 1] < -30);
  if (rel[1] > -10 && rel[1] < -2 && quiet([3, 4, 5, 6, 7])) return 's12';
  if (Math.abs(rel[2] + 9.5) < 4 && Math.abs(rel[4] + 14) < 4 && quiet([2, 4, 6, 7, 8, 9])) return 's135';
  if (k === 'square' || k === 'pulse' || k === 'saw') {
    let best = null, be = 1e9;
    for (const c of ['square', 'p33', 'pulse', 'p16', 'p12']) { const e = shapeErr(rel, c); if (e < be) { be = e; best = c; } }
    if (k !== 'saw') return best;
    if (best !== 'square' && be < shapeErr(rel, 'saw') - 3) return best; // een puls kan op een zaag lijken
  }
  return k;
}
// ruis: een schone toon herhaalt zich bijna perfect (zuiverheid ~0,98). Ruis maakt elke periode anders.
// Mediaan van de laatste 9 metingen, zodat het begin van een noot geen vals alarm geeft.
let clarHist = [];
function noiseScore() {
  clarHist.push(pitchClarity); if (clarHist.length > 9) clarHist.shift();
  const a = clarHist.slice().sort((x, y) => x - y);
  return a[a.length >> 1];
}
function filteredHint(rel, k) {
  let drop = 0, cnt = 0;
  for (let n = 5; n <= 9; n++) { const t = SHAPES[k].h(n); if (!t) continue; drop += Math.max(-50, 20 * Math.log10(t)) - rel[n - 1]; cnt++; }
  return cnt && drop / cnt > 12;
}
function updateShape(f0, now) {
  if (!f0 || env.level < -55 || now - shapeAt < 120) return;
  shapeAt = now;
  const rel = harmonics(f0), mix = 0.4;
  shapeSmooth = shapeSmooth ? shapeSmooth.map((v, i) => v * (1 - mix) + rel[i] * mix) : rel;
  const m = matchShape(shapeSmooth); let pct = Math.round(m.conf * 100);
  let k = refineShape(shapeSmooth, m.k);
  if (pct < 35 && k !== 's12' && k !== 's135') k = m.k;
  const ruleOnly = pct < 35 && k !== m.k; // herkend via de vaste regel, niet via het percentage
  if (ruleOnly) pct = 35;
  const filt = filteredHint(shapeSmooth, k) && k !== 'sine';
  shapeBest = pct >= 35 ? k : null;
  const clar = noiseScore(), noisy = pct >= 35 && clarHist.length >= 5 && clar < 0.95;
  const chip = PW_KEYS[k] ? (k === 'square' ? 'square' : 'pulse') : SHAPES[k].x ? '' : k;
  document.querySelectorAll('#shapeChips div').forEach((d) => d.classList.toggle('on', d.dataset.s === chip));
  const pwOn = pct >= 35 && PW_KEYS[k] && !(filt && (k === 'p16' || k === 'p12'));
  $('pwRow').classList.toggle('dim', !pwOn);
  document.querySelectorAll('#pwRow span').forEach((s) => s.classList.toggle('on', !!pwOn && s.dataset.w === PW_KEYS[k]));
  $('tagS12').classList.toggle('on', pct >= 35 && k === 's12');
  $('tagS135').classList.toggle('on', pct >= 35 && k === 's135');
  $('tagNoise').classList.toggle('on', noisy);
  const name = filt && (k === 'p16' || k === 'p12') ? tx('Smalle puls') : SHAPES[k].name;
  shapeShort = pct < 35 ? '' : name + (ruleOnly ? '' : ' ' + pct + '%'); // ook boven de golf tonen
  $('shapeConf').textContent = pct < 35 ? tx('twijfel: gemengd of sterk gefilterd') : name + (noisy ? ' ' + tx('+ Ruis') : '') + (ruleOnly ? '' : SEP + tx('{p}% zeker', { p: pct }));
  $('shapeText').textContent = SHAPES[k].say + (noisy ? ' ' + tx('Er zit ook ruis bij.') : '') + (filt ? ' ' + (k === 'p16' || k === 'p12' ? tx('Het filter staat flink dicht, dus de hoge boventonen zijn weg: de precieze breedte is dan niet te zien.') : tx('Het filter staat flink dicht, dus de hoge boventonen zijn weg.')) : '');
  if (vis('shape')) drawHarm(shapeSmooth, k);
}
function drawHarm(rel, k) {
  const { g, w, h, dpr } = prep($('cHarm'));
  const cw = w / HN, y = (db) => h - ((Math.max(-50, db) + 50) / 50) * (h - 6 * dpr);
  for (let n = 1; n <= HN; n++) {
    const x = (n - 1) * cw, top = y(rel[n - 1]);
    g.fillStyle = n % 2 ? C.acc : C.acc2; rr(g, x + cw * 0.2, top, cw * 0.6, h - top, 3 * dpr);
    const t = SHAPES[k].h(n), tdb = t > 0 ? 20 * Math.log10(t) : -50;
    g.fillStyle = C.ink; g.beginPath(); g.arc(x + cw / 2, y(tdb), 3.5 * dpr, 0, Math.PI * 2); g.fill();
  }
}
function drawShapeIcons() {
  document.querySelectorAll('#shapeChips div').forEach((d) => {
    const c = d.querySelector('canvas'); if (!c.clientWidth) return;
    const { g, w, h, dpr } = prep(c), f = SHAPES[d.dataset.s].f;
    g.strokeStyle = C.ink; g.lineWidth = 1.8 * dpr; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 80; i++) { const t = (i / 80) * 2, x = (i / 80) * w, yy = h / 2 - f(t) * h * 0.38; i ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  });
}

// ---------- toonhoogte en helderheid over tijd (LFO's en patronen) ----------
let VIEW_MS = 4000, TRACK_MS = 8000; // ingesteld via S.trackSec
let track = [], trackLabelAt = 0;
function trackPush(now) {
  const ok = lastF0 && env.level > -55;
  track.push({ t: now, m: ok ? 69 + 12 * Math.log2(lastF0 / S.a4) : null, c: env.level > -60 ? centroid() : null });
  while (track.length && now - track[0].t > TRACK_MS) track.shift();
}
const noteName = nn;
function trackRuns() { // één noot = stuk zonder stilte en zonder sprong van meer dan 1,5 halve toon
  const runs = []; let cur = null;
  const end = () => { if (cur) { cur.sort((a, b) => a - b); runs.push(Math.round(cur[cur.length >> 1])); } cur = null; };
  for (const p of track) {
    if (p.m == null) { end(); continue; }
    if (cur && Math.abs(p.m - cur[cur.length - 1]) > 1.5) end();
    (cur = cur || []).push(p.m);
  }
  end();
  return runs;
}
function trackLabel() {
  const pts = track.filter((p) => p.m != null);
  if (pts.length < 8) return { text: tx('speel een paar noten'), notes: [] };
  let glide = 0; for (let i = 1; i < pts.length; i++) { const d = Math.abs(pts[i].m - pts[i - 1].m); if (d > 0.12 && d < 1) glide++; }
  const notes = trackRuns().filter((n, i, a) => i === 0 || n !== a[i - 1]), uniq = [...new Set(notes)];
  if (glide > pts.length * 0.4) return { text: tx('glijdend: LFO op de toonhoogte'), notes: uniq };
  if (uniq.length === 1) return { text: tx('vaste toon:') + ' ' + noteName(uniq[0]), notes: uniq };
  for (let p = 2; p <= 6; p++) { // kleinste herhaling zoeken
    if (notes.length < p * 2) break;
    const tail = notes.slice(-p * 2);
    if (tail.slice(0, p).every((n, i) => n === tail[p + i]) && new Set(tail.slice(0, p)).size > 1) {
      const cyc = tail.slice(p), lo = cyc.indexOf(Math.min(...cyc)), ordered = cyc.slice(lo).concat(cyc.slice(0, lo));
      return { text: tx('patroon:') + ' ' + ordered.map(noteName).join(' · '), notes: uniq };
    }
  }
  if (uniq.length >= 4) return { text: tx('willekeurig: wisselende noten'), notes: uniq };
  return { text: uniq.map(noteName).join(SEP), notes: uniq };
}
let trackInfo = { text: '', notes: [] };
function drawTrack(now) {
  const { g, w, h, dpr } = prep($('cTrack'));
  if (now - trackLabelAt > 300) { trackLabelAt = now; trackInfo = trackLabel(); $('trackText').textContent = trackInfo.text; }
  const vis = track.filter((p) => now - p.t <= VIEW_MS), ms = vis.filter((p) => p.m != null).map((p) => p.m);
  const padT = 8 * dpr, padB = 16 * dpr, H = h - padT - padB, X = (t) => w - ((now - t) / VIEW_MS) * w;
  // helderheid: dunne lijn, logaritmisch 100 Hz tot 10 kHz
  g.strokeStyle = C.acc2; g.globalAlpha = 0.8; g.lineWidth = 1.4 * dpr; g.beginPath();
  let pen = false;
  for (const p of track) {
    if (p.c == null) { pen = false; continue; }
    const y = padT + H - Math.max(0, Math.min(1, Math.log10(p.c / 100) / 2)) * H;
    pen ? g.lineTo(X(p.t), y) : g.moveTo(X(p.t), y); pen = true;
  }
  g.stroke(); g.globalAlpha = 1;
  g.font = 10 * TS() * dpr + 'px system-ui, sans-serif'; g.fillStyle = C.mute;
  g.fillText('−' + S.trackSec + ' s', 2 * dpr, h - 3 * dpr); g.textAlign = 'right'; g.fillText(tx('nu'), w - 2 * dpr, h - 3 * dpr); g.textAlign = 'left';
  if (!ms.length) return;
  let lo = Math.floor(Math.min(...ms)), hi = Math.ceil(Math.max(...ms));
  if (hi - lo < 7) { const mid = (lo + hi) / 2; lo = Math.floor(mid - 3.5); hi = Math.ceil(mid + 3.5); }
  lo -= 1; hi += 1;
  const Y = (m) => padT + H - ((m - lo) / (hi - lo)) * H;
  g.strokeStyle = 'rgba(' + C.linergb + ',.12)'; g.lineWidth = dpr;
  for (const n of trackInfo.notes.slice(0, 8)) {
    if (n < lo || n > hi) continue;
    g.beginPath(); g.moveTo(0, Y(n)); g.lineTo(w, Y(n)); g.stroke();
    g.fillText(noteName(n), 3 * dpr, Y(n) - 3 * dpr);
  }
  // toonhoogte: trappen, onderbroken bij stilte
  g.strokeStyle = C.acc; g.lineWidth = 2.4 * LW() * dpr; g.lineJoin = 'round'; g.beginPath(); pen = false;
  let lastT = -1e9, prevY = 0;
  for (let i = 0; i < track.length; i++) {
    const p = track[i];
    if (p.m == null) { if (p.t - lastT > 350) pen = false; continue; } // korte stilte tussen noten: trap doorlopen
    const x = X(p.t), y = Y(p.m), x2 = i + 1 < track.length ? X(track[i + 1].t) : w;
    if (pen) { g.lineTo(x, prevY); g.lineTo(x, y); } else g.moveTo(x, y);
    g.lineTo(x2, y); pen = true; lastT = p.t; prevY = y;
  }
  g.stroke();
}

// ---------- A/B: klank bewaren en vergelijken ----------
let AB = load('ss-ab', []), abIdx = -1, abMatch = 0;
function abSel() { return abIdx >= 0 ? AB[abIdx] : null; }
function specLog() { // 160 punten, 30 Hz tot 16 kHz, in dB
  const bw = ctx.sampleRate / anM.fftSize, out = [];
  for (let i = 0; i < 160; i++) { const f = 30 * Math.pow(16000 / 30, i / 159); out.push(Math.round(binsMax(spec, bw, f * 0.891, f * 1.122))); }
  return out;
}
function abSave() {
  if (!ctx || env.level < -70) { $('abInfo').textContent = tx('speel eerst een klank'); return; }
  const f0 = smooth.f0 || 0, n = waveWindow(f0), start = triggerEnd(tdW, n);
  const wave = Array.from(snapshot(tdW, start, n)).map((v) => Math.round(v * 1000) / 1000);
  const num = AB.reduce((m, x) => Math.max(m, x.num || 0), 0) + 1;
  AB.unshift({ num, name: tx('Klank') + ' ' + num, spec: specLog(), wave, f0, cent: Math.round(smooth.cent), shape: shapeBest, decay: Math.round(env.decayMs), at: Date.now(),
    dev: demoNodes ? 'Demo' : curInput ? curInput.label : '', bpm: view === 'beat' ? bpm() : 0, fc: filt.open ? 0 : Math.round(filt.fc || 0), tags: [], note: '' });
  if (AB.length > 100) AB.pop();
  if (typeof renderSnd === 'function') renderSnd();
  try { localStorage.setItem('ss-ab', JSON.stringify(AB)); } catch (e) {}
  abIdx = 0; renderAB();
}
function renderAB() {
  const box = $('abList'); box.innerHTML = '';
  AB.forEach((x, i) => {
    if (i >= 6 && i !== abIdx) return; // alleen de nieuwste; de rest staat in Bewaard → Klanken
    const b = document.createElement('button'); b.textContent = x.name; b.setAttribute('aria-pressed', i === abIdx);
    b.onclick = () => { abIdx = abIdx === i ? -1 : i; renderAB(); };
    const del = document.createElement('button'); del.className = 'x'; del.setAttribute('aria-label', tx('{n} verwijderen', { n: x.name })); del.textContent = '×';
    del.onclick = () => { if (typeof delPhoto === 'function') delPhoto(x.num); AB.splice(i, 1); if (abIdx >= AB.length) abIdx = AB.length - 1; if (abIdx === i) abIdx = -1; try { localStorage.setItem('ss-ab', JSON.stringify(AB)); } catch (e) {} renderAB(); };
    box.append(b, del);
  });
  $('abCmp').hidden = abIdx < 0;
  $('abInfo').textContent = abIdx < 0 ? (AB.length ? tx('tik een klank om te vergelijken') : tx('bewaar een klank')) : tx('stippellijn') + ' = ' + AB[abIdx].name;
}
function updateAB(now) {
  const x = abSel(); if (!x) return;
  if (env.level < -70) { $('abPct').textContent = tx('stil'); return; }
  // hoe dicht zit je erbij: vorm van het spectrum (klankkleur), los van het volume
  const live = specLog();
  const rel = (arr) => { const mx = Math.max(...arr); return arr.map((v) => Math.max(-60, v - mx)); };
  const L = rel(live), R = rel(x.spec); let d = 0, n = 0;
  for (let i = 0; i < 160; i++) { if (L[i] <= -60 && R[i] <= -60) continue; d += Math.abs(L[i] - R[i]); n++; }
  const pct = n ? Math.max(0, Math.min(100, 100 - (d / n) * 4)) : 0;
  abMatch = abMatch * 0.8 + pct * 0.2;
  $('abMeter').style.width = abMatch.toFixed(0) + '%';
  $('abMeter').style.background = abMatch > 85 ? 'var(--acc2)' : 'var(--acc)';
  $('abPct').textContent = Math.round(abMatch) + '%';
  const rows = [
    [tx('Helderheid'), x.cent ? fmtHz(x.cent) : '–', smooth.cent ? fmtHz(smooth.cent) + (x.cent ? SEP + tx(smooth.cent > x.cent * 1.15 ? 'te helder' : smooth.cent < x.cent * 0.87 ? 'te dof' : 'goed') : '') : '–'],
    [tx('Vorm'), x.shape ? SHAPES[x.shape].name : '–', shapeBest ? SHAPES[shapeBest].name : '–'],
    [tx('Noot'), x.f0 ? noteOf(x.f0).name : '–', smooth.f0 ? noteOf(smooth.f0).name : '–'],
    ['Decay', x.decay ? x.decay + ' ms' : '–', env.decayMs ? Math.round(env.decayMs) + ' ms' : '–'],
  ];
  if (now - (updateAB.t || 0) > 200) {
    updateAB.t = now;
    $('abRows').innerHTML = rows.map((r) => '<span>' + r[0] + '</span><b>' + r[1] + '</b><i>' + tx('nu') + '</i><b>' + r[2] + '</b>').join('');
  }
}

// ---------- opnemen ----------
let rec = null, recParts = [], recStart = 0, recDest = null, recUrls = [];
function toggleRec() {
  if (rec) { rec.stop(); return; }
  if (!ctx) return;
  const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  let s = stream;
  if (!s) { recDest = ctx.createMediaStreamDestination(); anT.connect(recDest); s = recDest.stream; } // demo opnemen
  rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 256000 } : undefined);
  recParts = []; recStart = Date.now();
  rec.ondataavailable = (e) => e.data.size && recParts.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(recParts, { type: rec.mimeType || mime });
    const ext = blob.type.includes('webm') ? 'webm' : 'm4a';
    addRec({ blob, name: 'timbrescope-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + ext, secs: Math.round((Date.now() - recStart) / 1000) });
    if (recDest) { try { anT.disconnect(recDest); } catch (e) {} recDest = null; }
    rec = null; $('rec').classList.remove('on'); $('rec').setAttribute('aria-label', tx('Opnemen'));
  };
  rec.start(); $('rec').classList.add('on'); $('rec').setAttribute('aria-label', tx('Stop opname'));
}
function renderRecs() {
  const ul = $('recList'); ul.innerHTML = '';
  const old = recUrls; recUrls = []; setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 4000); // later vrijgeven: anders breekt een speler die net laadt
  if (!recs.length) { ul.innerHTML = '<li class="empty">' + (window.exampleBusyNow ? tx('Voorbeeld-opname wordt klaargezet…') : tx('Nog geen opnames. Tik op de rode knop.')) + '</li>'; return; }
  recs.forEach((r) => {
    const li = document.createElement('li');
    const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(r.blob); recUrls.push(a.src);
    const t = document.createElement('div'); t.className = 'rechead';
    const tn = document.createElement('span'); tn.textContent = (r.example ? tx('Voorbeeld') + ' · ' : '') + r.name + ' · ' + r.secs + ' sec' + (r.saved ? ' · ' + tx('gedeeld') : '') + (r.stored === false ? ' · ' + tx('niet bewaard') : '');
    const del = document.createElement('button'); del.className = 'mini'; del.setAttribute('aria-label', tx('{n} verwijderen', { n: r.name })); del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"></path></svg>';
    del.onclick = () => { if (confirm(tx('Opname {n} verwijderen?', { n: r.name }))) delRec(r); };
    t.append(tn, del);
    const ab = document.createElement('button'); ab.className = 'soft'; ab.textContent = tx('Analyseer'); ab.onclick = () => openAnalyse(r);
    const b = document.createElement('button'); b.textContent = r.saved ? tx('Deel opnieuw') : tx('Bewaar/deel'); b.onclick = () => share(r);
    const row = document.createElement('div'); row.className = 'row'; row.append(ab, b);
    li.append(t, a, row); ul.appendChild(li);
  });
}
async function share(r) {
  const file = new File([r.blob], r.shareName || r.name, { type: r.blob.type }); // na analyse: naam met BPM en toonsoort
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: r.name }); r.saved = true; renderRecs(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = r.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000); r.saved = true; renderRecs();
}

// ---------- ingang kiezen ----------
// Wie de demo verlaat en nog nooit een echt apparaat aansloot, ziet één keer ooit een rustige link naar de apparatenpagina.
function pickBuy() {
  const el = $('pickBuy'); el.hidden = true;
  let seen = '1'; try { seen = localStorage.getItem('ss-demobuy') || localStorage.getItem('ss-hadusb'); } catch (e) {}
  if (!demoNodes || seen) return;
  el.hidden = false; try { localStorage.setItem('ss-demobuy', '1'); } catch (e) {}
}
async function openPicker() {
  const list = $('pickList'); list.innerHTML = '';
  let devs = [];
  try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput'); } catch (e) {}
  const cur = stream ? stream.getAudioTracks()[0].getSettings().deviceId : null;
  devs.forEach((d, i) => {
    const b = document.createElement('button');
    b.textContent = (d.label || tx('Ingang') + ' ' + (i + 1)) + (USB_HINT.test(d.label) ? '  · USB' : '');
    b.setAttribute('aria-pressed', d.deviceId === cur);
    b.onclick = () => { $('pickDlg').close(); openInput(d.deviceId).catch(fail); };
    list.appendChild(b);
  });
  const demo = document.createElement('button'); demo.textContent = tx('Demo (zonder apparaat)');
  demo.setAttribute('aria-pressed', !!demoNodes);
  demo.onclick = () => { $('pickDlg').close(); openDemo(); };
  list.appendChild(demo);
  pickBuy();
  $('pickDlg').showModal();
}

// ---------- instellingen ----------
const SW = (c) => '<i class="sw" style="background:' + c + '"></i>';
const SETTINGS_UI = [
  { h: 'Taal' },
  { lang: true, t: 'Taal', s: 'De app start opnieuw in de gekozen taal.' },
  { h: 'Uiterlijk' },
  { k: 'accent', t: 'Kleur', s: 'Accentkleur van de hele app.', o: [['amber', SW('#FFB547') + 'Amber'], ['mint', SW('#5EE0C8') + 'Mint'], ['violet', SW('#B79CFF') + 'Violet']] },
  { k: 'theme', t: 'Weergave', s: 'Automatisch volgt je toestel. Zwart is echt zwart: rustig in het donker en zuinig op een OLED-scherm.', o: [['auto', 'Automatisch'], ['dark', 'Donker'], ['light', 'Licht'], ['black', 'Zwart']] },
  { k: 'text', t: 'Tekstgrootte', s: 'Groter is makkelijker af te lezen op afstand.', o: [['normaal', 'Normaal'], ['groot', 'Groot']] },
  { h: 'Indeling' },
  { k: 'layout', t: 'Indeling', s: 'Groot + 2 klein: alles op één scherm. Alles onder elkaar: scrollen, alle beelden tegelijk.', o: [['stage', 'Groot + 2 klein'], ['list', 'Alles onder elkaar']] },
  { k: 'strip', t: 'Meetwaarden-strook', s: 'Uit geeft meer ruimte aan de beelden.', o: [[true, 'Aan'], [false, 'Uit']] },
  { k: 'explain', t: 'Uitleg tonen', s: 'Zet uit als je weet wat alles betekent.', o: [[true, 'Aan'], [false, 'Uit']] },
  { reset: 'slots', t: 'Beelden op hun plek', s: 'Tik een klein beeld om het groot te maken. Met het rastericoon kies je welk beeld waar staat.', b: 'Standaard indeling terugzetten' },
  { h: 'Beelden' },
  { k: 'speed', t: 'Snelheid beeld', s: 'Hoe snel spectrum en spectrogram reageren. De meetwaarden blijven altijd even nauwkeurig.', o: [['snel', 'Snel'], ['normaal', 'Normaal'], ['rustig', 'Rustig']] },
  { k: 'zoom', t: 'Zoom golf', s: 'Hoeveel golven je naast elkaar ziet.', o: [[1, '1'], [3, '3'], [8, '8']] },
  { k: 'hist', t: 'Historie', s: 'Hoeveel seconden er boven de golf meelopen.', o: [[0, 'Uit'], [1, '1 s'], [3, '3 s'], [6, '6 s']] },
  { k: 'scale', t: 'Hoogte golf', s: 'Automatisch vult het venster. Echt niveau toont hoe hard het werkelijk is.', o: [['auto', 'Automatisch'], ['echt', 'Echt niveau']] },
  { k: 'lineW', t: 'Lijndikte', s: 'Voor de golf, de kicks en de toonhoogte.', o: [['dun', 'Dun'], ['normaal', 'Normaal'], ['dik', 'Dik']] },
  { k: 'specStyle', t: 'Spectrum', s: 'Staafjes of een vloeiende lijn.', o: [['bars', 'Staafjes'], ['line', 'Lijn']] },
  { k: 'peakLine', t: 'Piek-lijn in spectrum', s: 'Streepjes die even blijven hangen op de hoogste stand.', o: [[true, 'Aan'], [false, 'Uit']] },
  { k: 'range', t: 'Bereik spectrum', s: 'Bas zoomt in op 30 Hz tot 2 kHz: handig voor kicks en bas.', o: [['vol', '30 Hz–16 kHz'], ['bas', 'Bas']] },
  { k: 'trackSec', t: 'Toonhoogte over tijd', s: 'Hoeveel seconden je terugkijkt. Langer laat lange patronen zien.', o: [[4, '4 s'], [8, '8 s']] },
  { h: 'Meten' },
  { k: 'a4', t: 'Stemtoon A4', s: 'Verandert de nootnaam en de cents. De meting zelf blijft hetzelfde.', o: [[440, '440 Hz'], [442, '442 Hz'], [432, '432 Hz']] },
  { k: 'names', t: 'Nootnamen', s: 'Kruisen of mollen.', o: [['sharp', 'C♯ D♯ F♯'], ['flat', 'D♭ E♭ G♭']] },
  { h: 'Overig' },
  { k: 'wake', t: 'Scherm aan houden', s: 'Je scherm gaat niet op slot zolang de app luistert.', o: [[true, 'Aan'], [false, 'Uit']] },
  { reset: 'all', t: 'Alles terugzetten', s: 'Alle instellingen en de indeling terug naar standaard. Bewaarde A/B-klanken blijven.', b: 'Alles terugzetten' },
];

function renderSettings() {
  const body = $('setBody'); body.innerHTML = '';
  for (const it of SETTINGS_UI) {
    if (it.h) { const h = document.createElement('h3'); h.textContent = tx(it.h); const box = document.createElement('div'); box.className = 'set h'; box.appendChild(h); body.appendChild(box); continue; }
    const box = document.createElement('div'); box.className = 'set';
    box.innerHTML = '<b>' + tx(it.t) + '</b><small>' + tx(it.s) + '</small>';
    const seg = document.createElement('div'); seg.className = 'seg';
    if (it.lang) {
      seg.className = 'seg langs';
      for (const [code, nm] of Object.entries(LANGS)) {
        const b = document.createElement('button'); b.textContent = nm; b.lang = code; b.setAttribute('aria-pressed', code === LANG);
        b.onclick = () => { if (code === LANG) return; try { localStorage.setItem('ss-lang', code); } catch (e) {} location.reload(); };
        seg.appendChild(b);
      }
    } else if (it.reset) {
      const b = document.createElement('button'); b.textContent = tx(it.b);
      b.onclick = () => {
        if (it.reset === 'slots') S.slots = JSON.parse(JSON.stringify(DEF.slots));
        else S = JSON.parse(JSON.stringify(DEF));
        save(); applySettings(); renderSettings();
      };
      seg.appendChild(b);
    } else for (const [v, lab] of it.o) {
      const b = document.createElement('button'); b.innerHTML = /</.test(lab) ? lab : tx(String(lab)); b.setAttribute('aria-pressed', S[it.k] === v);
      b.onclick = () => { S[it.k] = v; save(); applySettings(); renderSettings(); };
      seg.appendChild(b);
    }
    box.appendChild(seg); body.appendChild(box);
  }
}

function applySettings() {
  applyTheme();
  document.body.classList.toggle('noexplain', !S.explain);
  document.body.classList.toggle('bigtext', S.text === 'groot');
  document.body.classList.toggle('listmode', S.layout === 'list');
  VIEW_MS = S.trackSec * 1000; TRACK_MS = VIEW_MS * 2;
  if (!$('stage').hidden) layout();
  keepAwake();
  if (an) an.smoothingTimeConstant = SPEEDS[S.speed].smooth;
  waveHist.length = 0; specPeak = null; sgramReset = true;
  requestAnimationFrame(drawShapeIcons);
}

// ---------- focusmodus ----------
function toggleFocus(card) {
  const on = !card.classList.contains('focus');
  document.querySelectorAll('.card.focus').forEach((c) => c.classList.remove('focus'));
  card.classList.toggle('focus', on);
  document.body.classList.toggle('focused', on);
  const b = card.querySelector('[data-focus]');
  b.setAttribute('aria-label', on ? tx('Terug') : b.dataset.label);
  b.innerHTML = on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>' : b.dataset.icon;
  sgramReset = true; waveHist.length = 0;
  requestAnimationFrame(drawShapeIcons);
}

// brede schermen (tablet, laptop): groot beeld + vier kleine tegelijk
const WIDE = matchMedia('(min-width: 760px) and (min-height: 600px)');
const WIDE_ORDER = { synth: ['wave', 'shape', 'sgram', 'change', 'spec', 'ptrack'], ab: ['spec', 'wave', 'change', 'shape', 'sgram', 'ptrack'], beat: ['kick', 'groove', 'lanes', 'bands'] };
let shown = [];
function shownPanels() {
  if (S.layout === 'list') return VIEW_PANELS[view];
  if (!WIDE.matches) return S.slots[view];
  const main = S.slots[view][0];
  return [main, ...WIDE_ORDER[view].filter((k) => k !== main)].slice(0, 5);
}
function vis(k) { return shown.includes(k); }
function showView(v) {
  if (v === 'beat' && view !== 'beat') { kickOnsets.length = 0; swingVals.length = 0; kickHzList.length = 0; } // opnieuw meten
  view = v;
  document.querySelectorAll('.card.focus').forEach((c) => toggleFocus(c));
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
  layout();
}
// groot beeld bovenaan, twee kleine eronder (liggend: ernaast)
function layout() {
  const list = S.layout === 'list', sl = shownPanels(); shown = sl;
  document.body.classList.toggle('wide', !list && WIDE.matches); $('stage').dataset.n = sl.length;
  document.querySelectorAll('.panel').forEach((p) => {
    let i = sl.indexOf(p.dataset.p);
    if (list && i > 0) i = 0; // alles groot, onder elkaar
    p.style.order = list ? sl.indexOf(p.dataset.p) : '';
    p.hidden = i < 0;
    p.classList.toggle('big', i === 0); p.classList.toggle('small', i > 0);
    p.style.gridArea = ['m', 'a', 'b', 'c', 'd'][i] || '';
    p.setAttribute('aria-label', i > 0 ? PANELS[p.dataset.p] + ': ' + tx('tik om groot te maken') : PANELS[p.dataset.p]);
  });
  $('ab').hidden = view !== 'ab';
  $('sTiles').hidden = view !== 'synth' || !S.strip; $('bTiles').hidden = view !== 'beat' || !S.strip;
  $('stageHint').hidden = view === 'ab';
  sgramReset = true; specPeak = null;
  requestAnimationFrame(drawShapeIcons);
}
// scherm aan houden zolang de app luistert (Safari vanaf iOS 16.4)
let wakeLock = null;
async function keepAwake() {
  const want = S.wake && document.body.classList.contains('live') && document.visibilityState === 'visible';
  try {
    if (want && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); }
    else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', keepAwake);
function swapToMain(k) {
  const sl = S.slots[view], i = sl.indexOf(k);
  if (i === 0) return;
  if (i > 0) [sl[0], sl[i]] = [sl[i], sl[0]];
  else { sl.unshift(k); sl.length = 3; } // breed scherm: een extra beeld wordt het grote
  save(); layout();
}
function openSlotPicker(k) {
  const list = $('slotList'); list.innerHTML = '';
  for (const n of VIEW_PANELS[view]) {
    const b = document.createElement('button'), sl = S.slots[view];
    const where = sl.indexOf(n);
    b.textContent = PANELS[n] + (where === 0 ? '  · ' + tx('groot') : where > 0 ? '  · ' + tx('klein') : '');
    b.setAttribute('aria-pressed', n === k);
    b.onclick = () => {
      const i = sl.indexOf(k), j = sl.indexOf(n);
      if (j >= 0) [sl[i], sl[j]] = [sl[j], sl[i]]; else sl[i] = n;
      save(); layout(); $('slotDlg').close();
    };
    list.appendChild(b);
  }
  $('slotDlg').showModal();
}
const PICK_BTN = '<button class="mini" data-pick aria-label="' + tx('Ander beeld kiezen') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"></path></svg></button>';
const FOCUS_BTN = '<button class="mini" data-focus aria-label="' + tx('Volledig scherm') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"></path></svg></button>';
function initPanels() {
  document.querySelectorAll('.panel').forEach((p) => {
    const lab = p.querySelector('.lab');
    let r = lab.querySelector('.r');
    if (!r) { r = document.createElement('span'); r.className = 'r'; if (lab.children[1]) r.appendChild(lab.children[1]); lab.appendChild(r); }
    if (!r.querySelector('[data-focus]')) r.insertAdjacentHTML('beforeend', FOCUS_BTN);
    r.querySelector('[data-focus]').insertAdjacentHTML('beforebegin', PICK_BTN);
    r.querySelector('[data-pick]').onclick = () => openSlotPicker(p.dataset.p);
    p.addEventListener('click', (e) => { if (!e.target.closest('button') && p.classList.contains('small')) swapToMain(p.dataset.p); });
  });
}
function fail(e) {
  const why = {
    NotAllowedError: tx('Geen toestemming voor geluid. Sta de microfoon toe in Safari (aA-knop in de adresbalk, Website-instellingen) en probeer opnieuw.'),
    NotFoundError: tx('Geen ingang gevonden. Sluit je synth of drumcomputer aan en probeer opnieuw.'),
    OverconstrainedError: tx('Deze ingang is er niet meer. Kies een andere via de knop rechtsboven.'),
    NotReadableError: tx('De ingang is bezet door een andere app. Sluit die app en probeer opnieuw.'),
  };
  alert(why[e.name] || tx('Geen toegang tot geluid ({e}). Probeer opnieuw.', { e: e.name }));
}

// ---------- knoppen ----------
$('start').onclick = () => openInput().catch(fail);
$('demo').onclick = async () => { await openDemo(); if (!localStorage.getItem('ss-tour')) setTimeout(startTour, 900); };
$('howto').onclick = async () => { await openDemo(); setTimeout(startTour, 900); };
$('tourNext').onclick = () => tourGo(tourI + 1);
$('tourSkip').onclick = endTour;
addEventListener('resize', () => { if (!$('tour').hidden) setTimeout(() => tourGo(tourI), 200); });
introAnim();
$('dev').onclick = openPicker;
$('pickClose').onclick = () => $('pickDlg').close();
$('settings').onclick = () => { renderSettings(); $('setDlg').showModal(); };
$('setClose').onclick = () => $('setDlg').close();
$('extras').onclick = () => $('xDlg').showModal();
$('xClose').onclick = () => $('xDlg').close();
$('xDev').onclick = () => { $('xDlg').close(); if (window.devOpenList) devOpenList(); };
$('xTour').onclick = () => { $('xDlg').close(); $('howto').click(); };
document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => showView(b.dataset.v)));
$('freeze').onclick = () => { frozen = !frozen; $('freeze').setAttribute('aria-pressed', frozen); $('freeze').textContent = frozen ? tx('Verder') : tx('Stilzetten'); };
$('rec').onclick = toggleRec;
$('showRecs').onclick = () => { $('recs').hidden = !$('recs').hidden; renderRecs(); };
$('saveLast').onclick = saveLast;
$('abSave').onclick = abSave;
addEventListener('beforeunload', (e) => { if (recs.some((r) => r.stored === false && !r.saved)) { e.preventDefault(); e.returnValue = ''; } }); // alleen als bewaren op het toestel mislukte
initPanels();
addEventListener('resize', () => requestAnimationFrame(drawShapeIcons)); // draaien of volledig scherm
WIDE.addEventListener('change', () => { if (document.body.classList.contains('live')) layout(); });
$('slotClose').onclick = () => $('slotDlg').close();
$('recsClose').onclick = () => ($('recs').hidden = true);
document.querySelectorAll('[data-focus]').forEach((b) => {
  b.dataset.label = b.getAttribute('aria-label'); b.dataset.icon = b.innerHTML;
  b.onclick = () => toggleFocus(b.closest('.card'));
});
applySettings();
renderAB();
