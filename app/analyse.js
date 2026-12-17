// Timbrescope · opname analyseren
// Los bestand. Gebruikt uit app.js: pitch, noteOf, nn, fmtHz, matchShape, refineShape, SHAPES, HN, med, wavBlob, share, openVideo, S, $.
// Raakt de live meters niet: alles wordt hier opnieuw berekend op de opgenomen samples.
'use strict';
const AN = { cur: null, x: null, sr: 0, t: 0, audio: null, url: '', raf: 0 };
const mmss = (t) => { const s = Math.max(0, Math.round(t)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const dB = (v) => (v > 0 ? 20 * Math.log10(v) : -120);
const fmtDb = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',') + ' dB';
const tick = () => new Promise((r) => setTimeout(r, 0));

// ---------- rekenhulp ----------
function fftIn(re, im) { // radix-2, in place
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}
// zelfde schaal als een AnalyserNode (Blackman-venster, dB van |X|/N)
function specAt(x, c, N, win, re, im, out) {
  const st = c - N / 2;
  for (let i = 0; i < N; i++) { const j = st + i; re[i] = (j >= 0 && j < x.length ? x[j] : 0) * win[i]; im[i] = 0; }
  fftIn(re, im);
  for (let i = 0; i < N / 2; i++) out[i] = dB(Math.hypot(re[i], im[i]) / N);
}
function biq(x, co) { // co = [b0,b1,b2,a0,a1,a2]
  const [b0, b1, b2, a0, a1, a2] = co.map((v) => v / co[3]), y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function rbj(type, f, q, sr) {
  const w = (2 * Math.PI * f) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q);
  return type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a] : [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + a, -2 * c, 1 - a];
}
function lufs(x, sr) { // ITU BS.1770 (mono): K-weging, blokken van 400 ms, poorten op −70 en −10
  const G = 4, A = Math.pow(10, G / 40), w = (2 * Math.PI * 1500) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2), sA = Math.sqrt(A);
  const shelf = [A * (A + 1 + (A - 1) * c + 2 * sA * al), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - 2 * sA * al), A + 1 - (A - 1) * c + 2 * sA * al, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - 2 * sA * al];
  const y = biq(biq(x, shelf), rbj('hp', 38, 0.5, sr));
  const bl = Math.round(0.4 * sr), hop = Math.round(0.1 * sr), z = [];
  for (let s = 0; s + bl <= y.length; s += hop) { let m = 0; for (let i = s; i < s + bl; i++) m += y[i] * y[i]; z.push(m / bl); }
  const L = (v) => -0.691 + 10 * Math.log10(v);
  const g1 = z.filter((v) => v > 0 && L(v) > -70); if (!g1.length) return -70;
  const rel = L(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
  const g2 = g1.filter((v) => L(v) > rel); return L(g2.reduce((a, b) => a + b, 0) / g2.length);
}
// filter schatten uit de boventonen (zelfde aanpak als de live knop-coach)
function filtEst(sp, f0, k, sr, N) {
  const bw = sr / N, H = Math.min(150, Math.floor(15000 / f0)), h = SHAPES[k || 'saw'].h;
  const amp = (n) => { const c = Math.round((n * f0) / bw); let m = -160; for (let i = c - 2; i <= c + 2; i++) if (sp[i] > m) m = sp[i]; return m; };
  const a1 = amp(1), dev = [];
  for (let n = 1; n <= H; n++) { const tv = h(n) / h(1); if (!(tv > 0.01)) continue; const m = amp(n); dev.push({ n, d: m < -95 ? -60 : m - a1 - 20 * Math.log10(tv) }); }
  if (dev.length < 4) return null;
  const sm = dev.map((x, i) => ({ n: x.n, d: med(dev.slice(Math.max(0, i - 2), i + 3).map((y) => y.d)) }));
  const base = med(sm.slice(0, 3).map((x) => x.d));
  let fc = 0, reso = 0, best = 0;
  for (let i = 1; i < sm.length; i++) {
    if (dev[i].d - base > best && dev[i].n * f0 > 150) { best = dev[i].d - base; reso = dev[i].n * f0; }
    if (!fc && sm[i].d < base - 3 && (i + 1 >= sm.length || sm[i + 1].d < base - 3)) {
      const a = sm[i - 1], b = sm[i], fr = (base - 3 - a.d) / (b.d - a.d || 1);
      fc = f0 * (a.n + (b.n - a.n) * Math.max(0, Math.min(1, fr)));
    }
  }
  if (best > 6) return { fc: reso, reso: true };
  return fc ? { fc: fc / 1.2 } : { fc: Math.min(15000, f0 * H), open: true };
}

// ---------- analyse ----------
async function decodeRec(blob) {
  const ac = typeof ctx !== 'undefined' && ctx ? ctx : (AN.ac = AN.ac || new (window.AudioContext || window.webkitAudioContext)());
  const ab = await blob.arrayBuffer();
  return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
async function analyseRec(r, prog = () => {}) {
  if (r.an) return r.an;
  const buf = await decodeRec(r.blob), sr = buf.sampleRate;
  let x = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / buf.numberOfChannels; }
  if (x.length > sr * 600) x = x.slice(0, sr * 600); // max 10 minuten
  const dur = x.length / sr, R = { dur, sr, x };

  // niveau, piek, clipping, DC
  let pk = 0, pkAt = 0, dc = 0, clips = []; let run = 0;
  for (let i = 0; i < x.length; i++) {
    const v = Math.abs(x[i]); dc += x[i];
    if (v > pk) { pk = v; pkAt = i; }
    if (v >= 0.99) { if (++run === 3 && (!clips.length || i / sr - clips[clips.length - 1] > 1)) clips.push(i / sr); } else run = 0;
  }
  R.peak = dB(pk); R.peakAt = pkAt / sr; R.clips = clips; R.dc = dc / x.length;
  R.lufs = lufs(x, sr); prog(0.08); await tick();

  // per kwart seconde: niveau, spectrum, toon, vorm, filter
  const N = 8192, win = new Float32Array(N), re = new Float64Array(N), im = new Float64Array(N), sp = new Float32Array(N / 2);
  for (let i = 0; i < N; i++) win[i] = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N);
  const xd = new Float32Array(x.length >> 1); for (let i = 0; i < xd.length; i++) xd[i] = (x[2 * i] + x[2 * i + 1]) / 2; // halve rate voor snelle toonmeting
  const H = 0.25, fr = [], bw = sr / N, chroma = new Float64Array(12);
  for (let t = H / 2; t < dur; t += H) {
    const c = Math.round(t * sr), a = Math.max(0, Math.round(c - (H * sr) / 2)), b = Math.min(x.length, Math.round(c + (H * sr) / 2));
    let ms = 0, p = 0; for (let i = a; i < b; i++) { ms += x[i] * x[i]; p = Math.max(p, Math.abs(x[i])); }
    const f = { t, db: dB(Math.sqrt(ms / Math.max(1, b - a))), pk: dB(p), f0: 0, k: null, pct: 0, fc: 0 };
    if (f.db > -60) {
      specAt(x, c, N, win, re, im, sp);
      let lo = 0, hi = 0, all = 0;
      for (let i = 1; i < N / 2; i++) {
        const fq = i * bw, pw = Math.pow(10, sp[i] / 10); all += pw; if (fq < 150) lo += pw; else if (fq > 4000) hi += pw;
        if (fq > 50 && fq < 2000) { const m = 69 + 12 * Math.log2(fq / 440); chroma[((Math.round(m) % 12) + 12) % 12] += Math.sqrt(pw); }
      }
      f.lo = 10 * Math.log10((lo + all * 1e-6) / all); f.hi = 10 * Math.log10((hi + all * 1e-6) / all); f.pl = lo; f.ph = hi; f.pa = all;
      const off = Math.round(c / 2) - 512;
      if (off > 0 && off + 1024 < xd.length) f.f0 = pitch(xd, sr / 2, 30, 1000, off, 1024);
      if (f.f0 && f.f0 * HN < sr / 2) {
        const rel = []; for (let n = 1; n <= HN; n++) { const ci = Math.round((n * f.f0) / bw); let m = -160; for (let i = ci - 2; i <= ci + 2; i++) if (sp[i] > m) m = sp[i]; rel.push(m); }
        const r0 = rel.map((d) => Math.max(-50, d - rel[0])), m = matchShape(r0);
        let k = refineShape(r0, m.k), pct = Math.round(m.conf * 100);
        if (pct < 35 && k !== 's12' && k !== 's135') k = m.k; else if (pct < 35) pct = 35;
        if (pct >= 35) { f.k = k; f.pct = pct; }
        const fe = filtEst(sp, f.f0, f.k, sr, N); if (fe) { f.fc = fe.fc; f.open = !!fe.open; }
      }
    }
    fr.push(f);
    if (fr.length % 24 === 0) { prog(0.08 + 0.62 * (t / dur)); await tick(); }
  }
  R.fr = fr;

  // tempo: herhaling in de aanslagen (vooral laag)
  const hop = 256, lowx = biq(biq(x, rbj('lp', 150, 0.707, sr)), rbj('lp', 150, 0.707, sr)), on = [], onL = [];
  let pe = 0, pl = 0;
  for (let s = 0; s + hop <= x.length; s += hop) {
    let e = 0, l = 0; for (let i = s; i < s + hop; i++) { e += x[i] * x[i]; l += lowx[i] * lowx[i]; }
    e = Math.sqrt(e / hop); l = Math.sqrt(l / hop);
    onL.push(Math.max(0, l - pl)); on.push(Math.max(0, l - pl) + 0.5 * Math.max(0, e - pe)); pe = e; pl = l;
  }
  prog(0.78); await tick();
  const hs = hop / sr, mean = on.reduce((a, b) => a + b, 0) / on.length, o = on.map((v) => v - mean);
  const ac = (L) => { let s = 0; for (let i = 0; i + L < o.length; i++) s += o[i] * o[i + L]; return s; };
  const a0 = ac(0) || 1, lo = Math.floor(60 / 170 / hs), hiL = Math.ceil(60 / 75 / hs), acv = [];
  for (let L = lo - 1; L <= hiL * 4 + 2; L++) acv[L] = ac(L) / a0;
  let bestL = 0, bs = -1;
  const acPk = (c) => Math.max(acv[c - 1] || 0, acv[c] || 0, acv[c + 1] || 0);
  for (let L = lo; L <= hiL; L++) { // kam over 1–4 tellen, licht voorkeur voor 120 BPM (anders wint soms 1,5 tel)
    const sc = ((acPk(L) + acPk(2 * L) + acPk(3 * L) + acPk(4 * L)) / 4) * Math.exp(-0.5 * Math.log2(60 / (L * hs) / 120) ** 2);
    if (sc > bs) { bs = sc; bestL = L; }
  }
  if (bestL && acv[bestL] > 0.15 && dur > 4) {
    const y0 = acv[bestL - 1], y1 = acv[bestL], y2 = acv[bestL + 1], d = (y0 - y2) / (2 * (y0 - 2 * y1 + y2)) || 0;
    let L4 = 4 * bestL; for (let L = 4 * bestL - 3; L <= 4 * bestL + 3; L++) if ((acv[L] || -1) > (acv[L4] || -1)) L4 = L; // 4 tellen: preciezer
    const z0 = acv[L4 - 1] || 0, z1 = acv[L4] || 0, z2 = acv[L4 + 1] || 0, d4 = (z0 - z2) / (2 * (z0 - 2 * z1 + z2)) || 0;
    const per = acv[L4] > 0.1 ? ((L4 + d4) * hs) / 4 : (bestL + d) * hs;
    const bp = 60 / per; R.bpm = Math.round(bp); R.per = Math.abs(bp - R.bpm) < 0.08 ? 60 / R.bpm : per; // apparaten draaien meestal op hele BPM R.beatSure = acv[bestL];
  }
  prog(0.84); await tick();

  // kick: lage aanslagen op de tel, toon gemeten zoals live (laagdoorlaat-kopie, 90–190 ms na de aanslag)
  if (R.bpm) {
    // tel-raster: fase waarop de lage aanslagen het best vallen
    const P = R.per, at = (t) => { const c = Math.round(t / hs); return Math.max(onL[c - 1] || 0, onL[c] || 0, onL[c + 1] || 0, onL[c + 2] || 0); };
    let ph = 0, pb = -1;
    for (let f = 0; f < P; f += hs) { let s2 = 0; for (let t = f; t < dur; t += P) s2 += at(t); if (s2 > pb) { pb = s2; ph = f; } }
    R.ph = ph;
    // kick = lage aanslag op de tel die duidelijk sterker is dan op de achtste ertussen (een bas op elke 8e telt niet)
    const lm = onL.reduce((a, b) => a + b, 0) / onL.length, cand = [];
    for (let t = ph; t < dur - 0.5; t += P) { const v = at(t); if (v > lm * 2 && v > at(t + P / 2) * 1.4) cand.push(t); }
    // en een kick zakt in toon (eerste 30 ms sneller trillen dan na 90 ms); een basnoot blijft gelijk
    const beat = P, kicks = [], hz = [], kAvg = new Float32Array(Math.round(sr * 0.45)); let kN = 0; const k1 = 1 - Math.exp((-2 * Math.PI * 300) / sr), len = Math.round(sr * 0.45);
    const zc = (a, i0, i1) => { let n = 0; for (let i = i0 + 1; i < i1; i++) if ((a[i - 1] < 0) !== (a[i] < 0)) n++; return n / (2 * ((i1 - i0) / sr)); };
    for (const t of cand) {
      let st = Math.max(0, Math.round((t - 0.03) * sr)), mx = 0;
      if (st + len > x.length) break;
      for (let i = st; i < st + sr * 0.1; i++) mx = Math.max(mx, Math.abs(x[i]));
      for (let i = st; i < st + sr * 0.1; i++) if (Math.abs(x[i]) > mx * 0.3) { st = Math.max(0, i - 40); break; }
      const lp = new Float32Array(len); let y = 0; for (let i = 0; i < len; i++) { y += k1 * (x[st + i] - y); lp[i] = y; }
      const early = zc(lp, Math.round(sr * 0.005), Math.round(sr * 0.035)), late = zc(lp, Math.round(sr * 0.09), Math.round(sr * 0.19));
      if (!(early > late * 1.4)) continue;
      kicks.push(t);
      if (hz.length < 40) { const f = pitch(lp, sr, 30, 200, Math.floor(sr * 0.09), Math.floor(sr * 0.1)); if (f > 25 && f < 200) hz.push(f); }
      for (let i = 0; i < len; i++) kAvg[i] += lp[i]; kN++;
    }
    if (kicks.length >= 4) {
      R.kicks = kicks;
      // gemiddelde van alle kicks: de kick is elke keer gelijk, de bas niet, dus de bas middelt weg
      const fa = kN >= 4 ? pitch(kAvg.map((v) => v / kN), sr, 30, 200, Math.floor(sr * 0.09), Math.floor(sr * 0.1)) : 0;
      const f = fa > 25 && fa < 200 ? fa : med(hz), same = hz.filter((v) => Math.abs(12 * Math.log2(v / f)) < 0.6).length;
      // alleen een toon noemen als de losse kicks het ermee eens zijn; anders speelt de bas te veel mee
      if (hz.length >= 3 && same >= hz.length * 0.5) R.kick = { f, m: Math.round(69 + 12 * Math.log2(f / S.a4)) };
      else if (hz.length >= 3) R.kickUnsure = true;
    }
    // swing: hats via hoogdoorlaat, zelfde paar-regel als live
    const hx = biq(x, rbj('hp', 6000, 0.7, sr)), blk = Math.round(sr / 1000), Lc = 32768, s16 = beat / 4, sv = [];
    for (let c0 = 0; c0 + Lc <= hx.length; c0 += Lc) {
      let mx = 0; for (let i = c0; i < c0 + Lc; i++) mx = Math.max(mx, Math.abs(hx[i]));
      if (mx < 0.01) continue;
      const thr = mx * 0.3, ons = []; let lastOn = -1e9, prev = 0;
      for (let b = c0; b + blk <= c0 + Lc; b += blk) {
        let p = 0; for (let i = b; i < b + blk; i++) p = Math.max(p, Math.abs(hx[i]));
        if (p > thr && p > prev * 3 + 1e-4 && b - lastOn > sr * 0.04) { let at = b; for (let i = b; i < b + blk; i++) if (Math.abs(hx[i]) > p * 0.3) { at = i; break; } ons.push(at / sr); lastOn = b; }
        prev = prev * 0.8 + p * 0.2;
      }
      for (let i = 0; i + 2 < ons.length; i++) { const a = ons[i + 1] - ons[i], b = ons[i + 2] - ons[i + 1], sum = a + b; for (const span of [2, 4]) if (Math.abs(sum - span * s16) < 0.12 * span * s16) { sv.push(Math.max(a, b) / sum); break; } }
    }
    const ok = sv.filter((v) => v > 0.45 && v < 0.78); // alleen echte swing (recht t/m triool)
    if (ok.length >= 8 && ok.length >= sv.length * 0.6) R.swing = med(ok) * 100;
  }
  prog(0.92); await tick();

  // toon: meest gespeelde noot + toonsoort (gok, Krumhansl)
  const hist = new Float64Array(12), notesM = {};
  fr.forEach((f) => { if (!f.f0) return; const m = Math.round(69 + 12 * Math.log2(f.f0 / S.a4)), w = Math.pow(10, f.db / 20); hist[((m % 12) + 12) % 12] += w; notesM[m] = (notesM[m] || 0) + w; });
  const top = Object.keys(notesM).sort((a, b) => notesM[b] - notesM[a])[0];
  if (top != null) R.root = { m: +top, name: nn(+top) };
  const nz = (v) => { const s = v.reduce((a, b) => a + b, 0) || 1; return Array.from(v, (x) => x / s); };
  const prof = nz(chroma).map((v, i) => v + nz(hist)[i]);
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const corr = (a, b) => { const ma = a.reduce((s, v) => s + v, 0) / 12, mb = b.reduce((s, v) => s + v, 0) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db || 1); };
  const keys = [];
  for (let k = 0; k < 12; k++) for (const [pf, mi] of [[MAJ, false], [MIN, true]]) keys.push({ k, mi, r: corr(prof, pf.map((_, i) => pf[(i - k + 12) % 12])) });
  keys.sort((a, b) => b.r - a.r);
  if (keys[0].r > 0.55 && keys[0].r - keys[1].r > 0.04) { const names = S.names === 'flat' ? NOTES_F : NOTES_S; R.key = { pc: keys[0].k, mi: keys[0].mi, name: names[keys[0].k] + (keys[0].mi ? '-mineur' : '-majeur') }; }

  // hoofdklank
  const sc = {}; fr.forEach((f) => { if (f.k) sc[f.k] = (sc[f.k] || 0) + 1; });
  const sk = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  if (sk && sc[sk] >= Math.max(4, fr.filter((f) => f.f0).length * 0.3)) R.shape = sk;

  R.sec = sections(R); R.ins = insights(R); R.sum = summary(R);
  prog(1); r.an = R; return R;
}

// stukken: grote veranderingen in niveau, laag en hoog (per seconde), daarna een naam op basis van niveau
function sections(R) {
  const fr = R.fr, per = 4, S1 = [];
  for (let i = 0; i < fr.length; i += per) {
    const g = fr.slice(i, i + per), lv = g.map((f) => Math.pow(10, f.db / 10));
    const m = lv.reduce((a, b) => a + b, 0) / g.length;
    const sum = (k) => g.reduce((a, f) => a + (f[k] || 0), 0), pa = sum('pa') || 1e-12; // aandelen over de hele seconde (losse hats vallen anders soms buiten een meting)
    S1.push({ db: 10 * Math.log10(m + 1e-12), lo: 10 * Math.log10(sum('pl') / pa + 1e-6), hi: 10 * Math.log10(sum('ph') / pa + 1e-6) });
  }
  const n = S1.length, W = 4, cand = [];
  for (let b = 4; b <= n - 4; b++) { // stukken van minstens 4 sec
    const A = S1.slice(Math.max(0, b - W), b), B = S1.slice(b, b + W), av = (a, k) => a.reduce((s, v) => s + Math.max(-50, v[k]), 0) / a.length;
    const d = Math.abs(av(A, 'db') - av(B, 'db')) / 3 + Math.abs(av(A, 'lo') - av(B, 'lo')) / 5 + Math.abs(av(A, 'hi') - av(B, 'hi')) / 5;
    cand.push({ b, d });
  }
  const cuts = [];
  cand.filter((c, i) => c.d > 1.5 && (!cand[i - 1] || c.d >= cand[i - 1].d) && (!cand[i + 1] || c.d > cand[i + 1].d)).sort((a, b) => b.d - a.d)
    .forEach((c) => { if (cuts.length < 7 && cuts.every((t) => Math.abs(t - c.b) >= 6)) cuts.push(c.b); });
  cuts.sort((a, b) => a - b);
  // fijner: binnen ±2 sec de plek waar het niveau het hardst verspringt (1 sec ervoor tegen 1 sec erna)
  const lv = (i0, i1) => { const g = fr.slice(Math.max(0, i0), Math.max(0, i1)); return g.length ? 10 * Math.log10(g.reduce((a, f) => a + Math.pow(10, f.db / 10), 0) / g.length + 1e-12) : -120; };
  let edges = [0, ...cuts.map((c) => {
    let bi = c * per, bd = -1;
    for (let i = c * per - 8; i <= c * per + 8; i++) { const d = Math.abs(lv(i, i + 4) - lv(i - 4, i)); if (i > 0 && i < fr.length && d > bd) { bd = d; bi = i; } }
    return bi * 0.25;
  }), R.dur];
  if (R.per) { // op de maat zetten
    const bar = 4 * R.per, inner = edges.slice(1, -1), snap = (t, z) => Math.round((t - z) / bar) * bar + z;
    let z = R.ph, bc = 1e9; // welke tel de '1' is: de keuze waarbij de wissels het best op de maat vallen
    for (let k = 0; k < 4; k++) { const zz = R.ph + k * R.per, c = inner.reduce((a, t) => a + Math.abs(t - snap(t, zz)), 0); if (c < bc) { bc = c; z = zz; } }
    edges = edges.map((t, i) => (i === 0 || i === edges.length - 1 ? t : snap(t, z))); R.z = z;
  }
  const sec = []; for (let i = 0; i + 1 < edges.length; i++) if (edges[i + 1] - edges[i] > 1) sec.push({ a: edges[i], b: edges[i + 1] });
  sec.forEach((s) => {
    const g = R.fr.filter((f) => f.t >= s.a && f.t < s.b), m = g.reduce((a, f) => a + Math.pow(10, f.db / 10), 0) / Math.max(1, g.length);
    s.db = 10 * Math.log10(m + 1e-12); s.lo = med(g.map((f) => f.lo)) ?? -60;
    const fc = g.filter((f) => f.fc).map((f) => Math.log2(f.fc)); s.rise = fc.length > 6 ? med(fc.slice(-4)) - med(fc.slice(0, 4)) : 0;
  });
  const mx = Math.max(...sec.map((s) => s.db)), mn = Math.min(...sec.map((s) => s.db));
  sec.forEach((s) => { if (R.kicks) s.kd = R.kicks.filter((t) => t >= s.a && t < s.b).length / ((s.b - s.a) / R.per); });
  // drop: met beat = kicks op (bijna) elke tel en luid; zonder beat = het luidste stuk
  const isDrop = (s) => (R.kicks ? s.kd > 0.2 && s.db >= mx - 9 : s.db >= mx - 2.5); // kick op minstens 1 op 5 tellen : bij een luide, wisselende baslijn valt niet elke kick te meten
  if (sec.length === 1) sec[0].name = 'Hele opname';
  else if (mx - mn < 4 && !(R.kicks && sec.some((s) => !isDrop(s)))) { sec.splice(1); sec[0].b = R.dur; sec[0].name = 'Hele opname'; } // geen echt verschil: één stuk
  else {
    let drops = 0;
    sec.forEach((s, i) => (s.drop = isDrop(s)));
    sec.forEach((s, i) => {
      const nx = sec[i + 1];
      if (s.drop) s.name = 'Drop' + (drops++ ? ' ' + drops : '');
      else if (nx && nx.drop && (s.rise > 0.7 || s.db > (sec[i - 1] ? sec[i - 1].db : -99) + 3)) s.name = 'Opbouw';
      else if (i === 0) s.name = 'Intro';
      else if (i === sec.length - 1) s.name = 'Outro';
      else if (s.db < mx - 6) s.name = 'Break';
      else s.name = 'Deel ' + (i + 1);
    });
    for (let i = sec.length - 1; i > 0; i--) { // twee drops achter elkaar zonder groot verschil: één drop
      const a = sec[i - 1], b = sec[i];
      if (a.drop && b.drop && Math.abs(a.db - b.db) < 4) { a.b = b.b; sec.splice(i, 1); }
    }
    let dn = 0; sec.forEach((s) => { if (s.drop) s.name = 'Drop' + (dn++ ? ' ' + dn : ''); });
    if (sec.length === 1) sec[0].name = sec[0].drop ? 'Drop' : 'Hele opname';
  }
  return sec;
}
const secAt = (R, t) => R.sec.find((s) => t >= s.a && t < s.b) || R.sec[R.sec.length - 1];

function sweeps(R) { // filter dat in ≥2 s minstens een octaaf opent of sluit (alleen bij een herkende synthklank)
  const fr = R.fr, v = fr.map((f) => (f.fc && f.k && f.fc > f.f0 * 2 ? Math.log2(f.fc) : null)), sm = v.map((_, i) => { const w = v.slice(Math.max(0, i - 3), i + 4).filter((y) => y != null); return w.length >= 3 ? med(w) : null; });
  const out = []; let i = 0;
  while (i < sm.length) {
    if (sm[i] == null) { i++; continue; }
    let j = i, dir = 0;
    for (let k = i + 1; k < sm.length && sm[k] != null; k++) { const d = Math.sign(sm[k] - sm[k - 1]); if (!dir && d) dir = d; if (d && d !== dir && Math.abs(sm[k] - sm[j]) > 0.15) break; if (dir && (sm[k] - sm[i]) * dir >= (sm[j] - sm[i]) * dir) j = k; }
    let i2 = i; for (let k = i; k < j; k++) if (Math.abs(sm[k] - sm[i]) < 0.2) i2 = k; // vlak begin niet meetellen
    if (j > i2 && Math.abs(sm[j] - sm[i2]) >= 1 && fr[j].t - fr[i2].t >= 2) { i = i2; out.push({ a: fr[i].t, b: fr[j].t, f1: Math.pow(2, sm[i]), f2: Math.pow(2, sm[j]) }); i = j + 1; } else i++;
  }
  return out.slice(0, 3);
}

function insights(R) {
  const I = [], add = (type, title, text, t, tip) => I.push({ type, title, text, t, tip });
  if (R.clips.length) add('warn', 'Te hard op ' + mmss(R.clips[0]), (R.clips.length > 1 ? R.clips.length + ' keer ' : '') + 'tegen 0 dB aan: kans op vervorming. Zet het volume iets lager bij opnemen.', R.clips[0], 'Zet het volume iets lager: op ' + mmss(R.clips[0]) + ' is het te hard.');
  else if (R.peak > -1) add('info', 'Piek ' + fmtDb(R.peak), 'Net onder de grens. Mag, maar er is weinig ruimte.', R.peakAt);
  if (R.peak < -12) add('warn', 'Zacht opgenomen', 'Piek ' + fmtDb(R.peak) + '. Zet de uitgang van je apparaat hoger: dan minder ruis.', R.peakAt, 'Neem harder op: de piek is maar ' + fmtDb(R.peak) + '.');
  if (Math.abs(R.dc) > 0.02) add('warn', 'Scheve nullijn', 'Het signaal ligt niet rond 0 (DC). Meestal een instelling of kabel.', null, 'Check je kabel of ingang: het signaal ligt scheef (DC).');
  const lead = R.fr.findIndex((f) => f.db > -50), tail = R.fr.length - 1 - [...R.fr].reverse().findIndex((f) => f.db > -50);
  if (lead > 0 && R.fr[lead].t > 1.2) add('info', 'Stilte aan het begin', (R.fr[lead].t - 0.12).toFixed(1).replace('.', ',') + ' sec. Knip die weg voor je deelt.', 0, 'Knip de stilte aan het begin weg (' + mmss(R.fr[lead].t) + ').');
  if (lead >= 0 && R.dur - R.fr[tail].t > 2) add('info', 'Stilte aan het eind', (R.dur - R.fr[tail].t).toFixed(1).replace('.', ',') + ' sec.', R.fr[tail].t);
  if (R.kick && R.key) {
    const names = S.names === 'flat' ? NOTES_F : NOTES_S; let d = ((((R.kick.m - R.key.pc) % 12) + 12) % 12);
    if (d === 0 || d === 7) add('ok', 'Kick past bij de toonsoort', 'Kick ' + nn(R.kick.m) + (d ? ' (de kwint van ' : ' (grondtoon ') + names[R.key.pc] + ').', R.kicks[0]);
    else { if (d > 6) d -= 12; add('info', 'Kick ' + Math.abs(d) + ' halve to' + (Math.abs(d) === 1 ? 'on' : 'nen') + (d > 0 ? ' te hoog' : ' te laag'), 'Kick ' + nn(R.kick.m) + ', toonsoort ' + R.key.name + '. Stem de kick ' + Math.abs(d) + (d > 0 ? ' lager' : ' hoger') + ', dan past hij beter.', R.kicks[0], 'Stem de kick ' + Math.abs(d) + ' halve to' + (Math.abs(d) === 1 ? 'on' : 'nen') + (d > 0 ? ' lager.' : ' hoger.')); }
  }
  if (R.kickUnsure) add('info', 'Kick-toon niet zeker', 'De bas speelt er te hard doorheen om de kick te meten. Neem een paar tellen kick alleen op.', R.kicks[0]);
  if (R.kick && !R.key) add('info', 'Kick ' + nn(R.kick.m), Math.round(R.kick.f) + ' Hz. Speel er een baslijn bij, dan zie ik of hij op toon staat.', R.kicks[0]);
  if (R.kick) {
    const bass = R.fr.filter((f) => f.f0 && f.f0 < 110).map((f) => f.f0), bf = med(bass);
    if (bass.length > 8 && Math.abs(12 * Math.log2(R.kick.f / bf)) < 1.5) {
      const s = R.sec.find((x) => /Drop/.test(x.name)) || R.sec[0];
      add('warn', 'Kick en bas botsen', 'Allebei rond ' + Math.round((R.kick.f + bf) / 2) + ' Hz' + (/Drop/.test(s.name) ? ' in de drop' : '') + '. Ze maskeren elkaar: kortere bas-decay, of zet de kick een paar halve tonen anders.', s.a, 'Kick en bas zitten op dezelfde hoogte: kortere bas-decay.');
    }
  }
  sweeps(R).forEach((w) => add('info', 'Filter ' + (w.f2 > w.f1 ? 'opent' : 'sluit') + ' ' + mmss(w.a) + '–' + mmss(w.b), 'Van ' + fmtHz(w.f1) + ' naar ' + fmtHz(w.f2) + '.' + (w.f2 > w.f1 && R.sec.some((s) => /Drop/.test(s.name) && Math.abs(s.a - w.b) < 3) ? ' Typische opbouw naar de drop.' : ''), w.a));
  if (R.swing) add('info', 'Swing ' + Math.round(R.swing) + '%', swingWord(R.swing) + ' (50% = recht, 58–62% = garage, 67% = triool).', null);
  if (R.lufs > -70) add('info', 'Luidheid ' + String(Math.round(R.lufs)).replace('-', '−') + ' LUFS', R.lufs > -12 ? 'Luider dan Spotify en YouTube afspelen (−14). Die zetten het zachter; je wint er niets mee.' : R.lufs < -20 ? 'Spotify en YouTube spelen rond −14 LUFS af. Voor een demo is dit prima; voor delen mag het luider.' : 'Netjes: Spotify en YouTube spelen rond −14 LUFS af.', null);
  const drop = R.sec.find((s) => /^Drop/.test(s.name));
  if (drop && drop.b - drop.a >= 5) I.push({ type: 'tipOnly', tip: 'Voor Instagram of TikTok: maak een video van de drop (' + mmss(drop.a) + '–' + mmss(Math.min(drop.b, drop.a + 30)) + ').' });
  return I;
}
function summary(R) {
  const shape = R.shape ? SHAPES[R.shape].name.toLowerCase().replace('sine', 'sinus') : '', drop = R.sec.some((s) => /^Drop/.test(s.name));
  const sw = R.sweeps || sweeps(R), rise = sw.some((w) => w.f2 > w.f1);
  let s = 'Een opname van ' + mmss(R.dur);
  if (R.bpm) s += ' op ' + R.bpm + ' BPM';
  if (R.key) s += ' in ' + R.key.name; else if (R.root) s += ' rond ' + R.root.name;
  if (shape) s += ', met vooral een ' + shape + ' als klank';
  if (rise) s += (shape ? ' en' : ', met') + ' een filter dat opent' + (drop ? ' naar de drop' : '');
  else if (drop) s += (shape ? ' en' : ', met') + ' een duidelijke drop';
  const chips = [];
  if (R.bpm) chips.push(R.bpm + ' BPM'); if (R.key) chips.push(R.key.name); if (R.swing) chips.push('swing ' + Math.round(R.swing) + '%');
  if (R.lufs > -70) chips.push(String(Math.round(R.lufs)).replace('-', '−') + ' LUFS'); if (shape) chips.push(SHAPES[R.shape].name);
  const tips = [...R.ins.filter((i) => i.type === 'warn' && i.tip), ...R.ins.filter((i) => i.type !== 'warn' && i.tip)].slice(0, 3).map((i) => i.tip);
  return { text: s + '.', chips, tips };
}

// ---------- scherm ----------
async function openAnalyse(r) {
  AN.r = r; AN.cols = null; AN.loop = null; $('anTitle').textContent = r.name.replace(/^timbrescope-/, '').replace(/\.[a-z0-9]+$/, '');
  $('anBody').hidden = true; $('anBusy').hidden = false; $('anProg').style.width = '0%'; $('anMsg').textContent = 'Analyseren… (' + r.secs + ' sec)';
  if (!$('anDlg').open) $('anDlg').showModal();
  let R; try { R = await analyseRec(r, (p) => ($('anProg').style.width = p * 100 + '%')); } catch (e) { console.error(e); $('anMsg').textContent = 'Deze opname kan ik niet openen.'; return; }
  if (AN.r !== r) return;
  AN.cur = R; AN.t = (R.sec.find((s) => /^Drop/.test(s.name)) || R.sec[0]).a + 0.5;
  $('anBusy').hidden = true; $('anBody').hidden = false;
  $('anSum').textContent = R.sum.text;
  $('anChips').innerHTML = ''; R.sum.chips.forEach((c) => { const s = document.createElement('span'); s.textContent = c; $('anChips').appendChild(s); });
  $('anTips').innerHTML = ''; R.sum.tips.forEach((t) => { const li = document.createElement('li'); li.textContent = t; $('anTips').appendChild(li); });
  $('anTipsWrap').hidden = !R.sum.tips.length;
  const ul = $('anIns'); ul.innerHTML = '';
  R.ins.filter((i) => i.type !== 'tipOnly').forEach((i) => {
    const li = document.createElement('li'); li.className = 'an-' + i.type;
    const ic = document.createElement('i'); ic.textContent = i.type === 'warn' ? '!' : i.type === 'ok' ? '✓' : 'i';
    const p = document.createElement('p'), b = document.createElement('b'); b.textContent = i.title; p.append(b, ' ' + i.text);
    li.append(ic, p); if (i.t != null) { li.tabIndex = 0; li.onclick = () => { AN.t = i.t; drawAn(); $('cAn').scrollIntoView({ block: 'center', behavior: 'smooth' }); }; }
    ul.appendChild(li);
  });
  if (!ul.children.length) ul.innerHTML = '<li class="an-ok"><i>✓</i><p>Niets opvallends gevonden.</p></li>';
  const drop = R.sec.find((s) => /^Drop/.test(s.name));
  $('anSplitSec').textContent = 'Per stuk (' + R.sec.length + ')'; $('anSplitSec').hidden = R.sec.length < 2;
  $('anSplitDrop').hidden = !drop;
  $('anLoopRow').hidden = !R.per; $('anTrim').textContent = 'Stilte weg + fades';
  const ext = (r.name.match(/\.[a-z0-9]+$/i) || ['.wav'])[0]; r.shareName = smartName('', R, r) + ext; // delen met slimme naam
  if (AN.url) URL.revokeObjectURL(AN.url); AN.url = URL.createObjectURL(r.blob); AN.audio = new Audio(AN.url); AN.audio.onended = stopAnPlay; $('anPlay').textContent = '▶ Speel';
  requestAnimationFrame(drawAn);
}
const SEC_COL = { Drop: 'acc', 'Hele opname': 'acc', Opbouw: 'mid', Break: 'mute', Intro: 'mute', Outro: 'mute' };
function drawAn() {
  const R = AN.cur; if (!R || $('anBody').hidden) return;
  const { g, w, h, dpr } = prep($('cAn')), cs = getComputedStyle(document.documentElement);
  const acc = cs.getPropertyValue('--acc').trim(), mute = cs.getPropertyValue('--mute').trim(), ink = cs.getPropertyValue('--ink').trim(), acc2 = cs.getPropertyValue('--acc2').trim(), warn = cs.getPropertyValue('--warn').trim(), line = cs.getPropertyValue('--line').trim();
  const wh = h - 44 * dpr, mid = wh / 2 + 6 * dpr, x = R.x, step = x.length / w;
  if (!AN.cols || AN.cols.length !== w) { // min/max per kolom, eenmalig
    AN.cols = new Float32Array(w * 2);
    for (let c = 0; c < w; c++) { let lo = 0, hi = 0; const a = Math.floor(c * step), b = Math.floor((c + 1) * step); for (let i = a; i < b; i += 4) { if (x[i] < lo) lo = x[i]; if (x[i] > hi) hi = x[i]; } AN.cols[2 * c] = lo; AN.cols[2 * c + 1] = hi; }
  }
  const pk = Math.max(1e-3, Math.pow(10, R.peak / 20)), amp = (wh / 2 - 8 * dpr) / pk;
  R.sec.forEach((s) => {
    const x0 = (s.a / R.dur) * w, x1 = (s.b / R.dur) * w, kind = SEC_COL[s.name.replace(/ \d+$/, '')] || 'mid';
    g.fillStyle = kind === 'acc' ? acc : kind === 'mute' ? mute : ink; g.globalAlpha = kind === 'acc' ? 0.9 : kind === 'mute' ? 0.55 : 0.7;
    for (let c = Math.floor(x0); c < x1 && c < w; c++) g.fillRect(c, mid - AN.cols[2 * c + 1] * amp, 1, Math.max(1, (AN.cols[2 * c + 1] - AN.cols[2 * c]) * amp));
    g.globalAlpha = 1; g.fillStyle = line; g.fillRect(Math.round(x0), 4 * dpr, 1, wh);
    g.fillStyle = mute; g.font = '600 ' + 11 * dpr + 'px Figtree, sans-serif'; g.textBaseline = 'top';
    if (x1 - x0 > 30 * dpr) g.fillText(s.name, x0 + 4 * dpr, wh + 22 * dpr, x1 - x0 - 6 * dpr);
  });
  if (AN.loop) { g.fillStyle = acc2; g.globalAlpha = 0.16; g.fillRect((AN.loop.a / R.dur) * w, 0, ((AN.loop.b - AN.loop.a) / R.dur) * w, wh + 4 * dpr); g.globalAlpha = 1; }
  R.ins.forEach((i) => { if (i.t == null || i.type === 'tipOnly') return; g.fillStyle = i.type === 'warn' ? warn : i.type === 'ok' ? acc2 : acc; g.beginPath(); g.arc((i.t / R.dur) * w, wh + 10 * dpr, 4 * dpr, 0, 7); g.fill(); });
  const cx = (AN.t / R.dur) * w; g.fillStyle = acc2; g.fillRect(cx - dpr, 0, 2 * dpr, wh + 4 * dpr);
  $('anAt').textContent = mmss(AN.t) + ' / ' + mmss(R.dur);
  momentCard(R, AN.t);
}
function momentCard(R, t) {
  const near = R.fr.filter((f) => Math.abs(f.t - t) <= 0.5), f0 = med(near.filter((f) => Math.abs(f.t - t) <= 0.3 && f.f0).map((f) => f.f0));
  const sc = {}; near.forEach((f) => f.k && (sc[f.k] = (sc[f.k] || 0) + f.pct)); const k = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  const pct = k ? Math.round(med(near.filter((f) => f.k === k).map((f) => f.pct))) : 0;
  const fcs = near.filter((f) => f.fc && f.k), fc = fcs.length ? med(fcs.map((f) => f.fc)) : 0, open = fcs.length && fcs.filter((f) => f.open).length > fcs.length / 2;
  const fn = R.fr[Math.min(R.fr.length - 1, Math.floor(t / 0.25))], s = secAt(R, t);
  const val = (lab, v) => '<div><small>' + lab + '</small><b>' + v + '</b></div>';
  let html = '<small class="anwhen">Op ' + mmss(t) + ' · ' + s.name + '</small><div class="angrid">' + val('Noot', f0 ? noteOf(f0).name : '–') + val('Vorm', k ? SHAPES[k].name + ' ' + pct + '%' : '–') + val('Filter', fc ? (open ? 'open' : '≈ ' + fmtHz(fc)) : '–') + val('Niveau', fn && fn.db > -90 ? fmtDb(fn.db) : 'stil') + '</div>';
  const hit = R.ins.find((i) => i.t != null && i.type !== 'tipOnly' && Math.abs(i.t - t) < 1.5);
  if (hit) html += '<p class="anhit"><b>' + hit.title + ':</b> ' + hit.text + '</p>';
  $('anMom').innerHTML = html;
}
function anSeek(e) {
  const R = AN.cur; if (!R) return; const b = $('cAn').getBoundingClientRect();
  AN.t = Math.max(0, Math.min(R.dur - 0.01, ((e.clientX - b.left) / b.width) * R.dur));
  // vlakbij een stip? dan erop springen
  const hit = R.ins.find((i) => i.t != null && i.type !== 'tipOnly' && Math.abs(((i.t - AN.t) / R.dur) * b.width) < 10);
  if (hit) AN.t = hit.t;
  if (AN.audio && !AN.audio.paused) AN.audio.currentTime = AN.t;
  drawAn();
}
function toggleAnPlay() {
  const a = AN.audio; if (!a) return;
  if (!a.paused) { stopAnPlay(); return; }
  a.currentTime = AN.t; a.play().catch(() => {}); $('anPlay').textContent = '❚❚ Stop';
  const fr = () => { if (a.paused) return; AN.t = a.currentTime; drawAn(); AN.raf = requestAnimationFrame(fr); }; fr();
}
function stopAnPlay() { if (AN.audio) AN.audio.pause(); cancelAnimationFrame(AN.raf); $('anPlay').textContent = '▶ Speel'; }

// ---------- knippen en opsplitsen ----------
// slimme naam: bron_deel_124bpm_F#m (handig in Ableton en Bestanden)
function shortBase(name) {
  const n = name.replace(/\.[a-z0-9]+$/i, ''); let m;
  if ((m = n.match(/^timbrescope-\d{4}-(\d\d)-(\d\d)-(\d\d)-(\d\d)/))) return 'jam-' + m[1] + m[2] + '-' + m[3] + m[4];
  if ((m = n.match(/^timbrescope-laatste-\d+s-(\d\d)-(\d\d)/))) return 'laatste-' + m[1] + m[2];
  return n.replace(/[^\w\-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'opname';
}
function keyTag(R) { return R.key ? R.key.name.replace('♯', '#').replace('♭', 'b').replace('-mineur', 'm').replace('-majeur', '') : ''; }
function smartName(part, R = AN.cur, r = AN.r) {
  return [shortBase(r.name), part, R && R.bpm ? R.bpm + 'bpm' : '', R ? keyTag(R) : ''].filter(Boolean).join('_');
}
const baseName = () => smartName('');
function fadeIO(s, sr, fi, fo) { // korte fades tegen klikjes
  const a = Math.min(s.length >> 1, Math.round(fi * sr)), b = Math.min(s.length >> 1, Math.round(fo * sr));
  for (let i = 0; i < a; i++) s[i] *= i / a; for (let i = 0; i < b; i++) s[s.length - 1 - i] *= i / b;
  return s;
}
function cutWav(a, b, x, fade = true) { const R = AN.cur, s = (x || R.x).slice(Math.floor(a * R.sr), Math.floor(b * R.sr)); return wavBlob([fade ? fadeIO(s, R.sr, 0.003, 0.003) : s], R.sr); }
const secFile = (s, x, tag) => new File([cutWav(s.a, s.b, x)], smartName((tag || s.name.toLowerCase().replace(/\s+/g, '')) + '-' + mmss(s.a).replace(':', 'm')) + '.wav', { type: 'audio/wav' });
function loopFile(bars) { // precies op de maat, vanaf de maatstreep bij de cursor; zonder fades zodat hij naadloos loopt
  const R = AN.cur, bar = 4 * R.per, z = R.z != null ? R.z : R.ph || 0;
  let a = z + Math.floor((AN.t - z) / bar + 1e-6) * bar; if (a < 0) a += bar;
  if (a + bars * bar > R.dur) a = Math.max(z % bar, z + Math.floor((R.dur - bars * bar - z) / bar) * bar);
  const n = Math.round(bars * bar * R.sr), i0 = Math.round(a * R.sr);
  if (i0 < 0 || i0 + n > R.x.length) return null;
  AN.loop = { a, b: a + bars * bar }; drawAn();
  return new File([wavBlob([R.x.slice(i0, i0 + n)], R.sr)], smartName('loop-' + bars + (bars === 1 ? 'maat' : 'maten') + '-' + mmss(a).replace(':', 'm')) + '.wav', { type: 'audio/wav' });
}
async function trimRec() { // stilte aan begin en eind weg, met fades; wordt een nieuwe opname
  const R = AN.cur, x = R.x, thr = 0.00316; // −50 dB
  let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < thr) a++; while (b > a && Math.abs(x[b]) < thr) b--;
  if (b - a < R.sr * 0.2) return;
  a = Math.max(0, a - Math.round(R.sr * 0.01)); b = Math.min(x.length, b + Math.round(R.sr * 0.05));
  const s = fadeIO(x.slice(a, b), R.sr, 0.005, 0.02), r0 = AN.r;
  const r = await addRec({ blob: wavBlob([s], R.sr), name: smartName('bijgeknipt') + '.wav', secs: Math.round(s.length / R.sr) });
  $('anTrim').textContent = 'Klaar: ' + (a / R.sr).toFixed(1).replace('.', ',') + ' sec vooraan, ' + ((x.length - b) / R.sr).toFixed(1).replace('.', ',') + ' sec achteraan weg';
  if (AN.r === r0) setTimeout(() => openAnalyse(r), 900);
}
async function shareFiles(files) {
  if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }, i * 300));
}
function splitBands() {
  const R = AN.cur, sr = R.sr, two = (x, t, f) => biq(biq(x, rbj(t, f, 0.707, sr)), rbj(t, f, 0.707, sr));
  const low = two(R.x, 'lp', 200), high = two(R.x, 'hp', 2000), mid = two(two(R.x, 'hp', 200), 'lp', 2000), all = { a: 0, b: R.dur };
  return [secFile(all, low, 'laag'), secFile(all, mid, 'midden'), secFile(all, high, 'hoog')];
}
function shareSummary() { // afbeelding 1080×1350 van de samenvatting
  const R = AN.cur, cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const g = cv.getContext('2d');
  const acc = VID_ACC[S.accent] || VID_ACC.amber, gr = g.createLinearGradient(0, 0, 0, 1350); gr.addColorStop(0, '#1F232A'); gr.addColorStop(1, '#0B0D10'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  const wrap = (txt, x, y, mw, lh) => { let line = ''; for (const w of txt.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > mw && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; } g.fillText(line, x, y); return y + lh; };
  g.textBaseline = 'top'; g.fillStyle = '#A3ABB5'; g.font = '600 34px Figtree, sans-serif'; g.fillText('Wat ik maakte', 80, 90);
  g.fillStyle = '#F2F4F7'; g.font = "700 64px 'Bricolage Grotesque', sans-serif"; let y = wrap(R.sum.text, 80, 150, 920, 78) + 30;
  const cols = 920, step = R.x.length / cols; g.fillStyle = acc;
  for (let c = 0; c < cols; c++) { let m = 0; for (let i = Math.floor(c * step); i < (c + 1) * step; i += 8) m = Math.max(m, Math.abs(R.x[i])); const hh = (m / Math.pow(10, R.peak / 20)) * 110; g.fillRect(80 + c, y + 120 - hh, 1, hh * 2); }
  y += 290; g.font = '600 36px Figtree, sans-serif'; g.fillStyle = '#A3ABB5';
  R.sum.tips.forEach((t, i) => { g.fillStyle = acc; g.fillText(i + 1 + '', 80, y); g.fillStyle = '#F2F4F7'; y = wrap(t, 130, y, 870, 48) + 18; });
  g.fillStyle = '#A3ABB5'; g.font = '600 30px Figtree, sans-serif'; g.textAlign = 'right'; g.fillText('Timbrescope', 1000, 1270);
  cv.toBlob((b) => b && shareFiles([new File([b], baseName() + '-samenvatting.png', { type: 'image/png' })]), 'image/png');
}

$('anClose').onclick = () => { stopAnPlay(); $('anDlg').close(); };
$('anDlg').addEventListener('close', stopAnPlay);
$('anPlay').onclick = toggleAnPlay;
$('cAn').addEventListener('pointerdown', (e) => { $('cAn').setPointerCapture(e.pointerId); anSeek(e); });
$('cAn').addEventListener('pointermove', (e) => { if (e.buttons) anSeek(e); });
$('anCut').onclick = () => shareFiles([secFile(secAt(AN.cur, AN.t))]);
$('anVid').onclick = () => { const s = secAt(AN.cur, AN.t), b = Math.min(s.b, s.a + 60); openVideo({ blob: cutWav(s.a, b), name: baseName() + '-' + s.name.toLowerCase().replace(/\s+/g, '') + '.wav', secs: Math.round(b - s.a) }); };
$('anSplitSec').onclick = () => shareFiles(AN.cur.sec.map((s) => secFile(s)));
$('anSplitBand').onclick = () => shareFiles(splitBands());
$('anSplitDrop').onclick = () => { const s = AN.cur.sec.find((x) => /^Drop/.test(x.name)); if (s) shareFiles([secFile(s)]); };
$('anShare').onclick = shareSummary;
addEventListener('resize', () => { AN.cols = null; drawAn(); });

// ---------- bestand openen (bijv. een export uit Ableton of een opname uit Bestanden) ----------
$('openFile').onclick = () => $('fileIn').click();
document.querySelectorAll('#anLoopRow button').forEach((b) => (b.onclick = () => { const f = loopFile(+b.dataset.bars); if (f) shareFiles([f]); }));
$('anTrim').onclick = trimRec;
$('fileIn').onchange = async () => {
  const f = $('fileIn').files[0]; $('fileIn').value = ''; if (!f) return;
  let secs = 0; try { secs = Math.round((await decodeRec(f)).duration); } catch (e) { alert('Dit bestand kan ik niet openen. Probeer WAV, M4A, MP3 of AIFF.'); return; }
  const r = { blob: f, name: f.name, secs, saved: true }; // staat al op je toestel
  await addRec(r); openAnalyse(r);
};
