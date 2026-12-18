// Apparaatkeuze ("Wat sluit je aan?"), herkenning via de USB-naam en stappen per apparaat.
// Gegevens: ../assets/devices.js (window.DEVICES). Verandert niets aan de metingen.
(function () {
  const D = window.DEVICES || [];
  const KEY = 'ss-device';
  const STEP = {
    cable: 'USB-C-datakabel, direct aansluiten (geen hub).',
    aira: 'Op iPhone of iPad: zet hem aan met <b>[C (EXIT)]</b> ingedrukt.',
    elektron: 'Op het apparaat: SETTINGS > SYSTEM > USB-instelling op <b>USB AUDIO/MIDI</b>.',
    teusb: 'Werk de software bij en zet USB-geluid aan in de instellingen.',
    update: 'Werk de software bij naar de nieuwste versie.',
    unsure: 'Niet bevestigd op iPhone. Lukt het niet, gebruik dan een audio-interface.',
    iface: 'Stuurt geen geluid via USB. Sluit de koptelefoon- of line-uitgang aan op een USB-C-audio-interface.',
  };
  const VIEW = { synth: 'synth', drum: 'beat' };
  const SURE = { mid: 'deels bevestigd', low: 'niet bevestigd' };
  const RE = D.map((d) => (d.match ? new RegExp(d.match, 'i') : null));
  const byId = (id) => D.find((d) => d.id === id) || null;
  let chosen = null; try { chosen = byId(localStorage.getItem(KEY)); } catch (e) {}
  let generic = null, viewFor = null;

  function save() { try { chosen ? localStorage.setItem(KEY, chosen.id) : localStorage.removeItem(KEY); } catch (e) {} }

  // teksten van de stappen (html), zonder de laatste "Tik op Start"
  window.devStepHtml = (d) => d.steps.map((s) => tx(STEP[s]));
  window.devCurrent = () => chosen;
  window.devMatch = (label) => { for (let i = 0; i < D.length; i++) if (RE[i] && RE[i].test(label || '')) return D[i]; return null; };

  // aangeroepen door openInput, vóór go(): apparaat herkennen en de passende tab openen
  window.devOnInput = (label, usb) => {
    const hit = usb ? window.devMatch(label) : null;
    if (hit && hit !== chosen) { chosen = hit; save(); render(); }
    const d = hit || chosen;
    if (d && d.id !== viewFor && VIEW[d.kind]) { viewFor = d.id; view = VIEW[d.kind]; }
  };

  function render() {
    const box = $('devChips'), ol = $('devSteps');
    if (!box || !ol) return;
    if (generic === null) generic = ol.innerHTML;
    box.innerHTML = '';
    const chips = D.filter((d) => d.chip).slice(0, 5);
    const other = chosen && !chosen.chip ? chosen : null;
    chips.forEach((d) => box.appendChild(chip(d.short, chosen === d, () => { chosen = chosen === d ? null : d; save(); render(); })));
    box.appendChild(chip(other ? other.short : tx('Ander apparaat'), !!other, openList, true));
    if (!chosen) { ol.innerHTML = generic; return; }
    const lis = window.devStepHtml(chosen);
    const AFF = ' <span data-aff-box hidden><a data-aff="{id}" class="afflink" hidden>{t}</a> <small class="affmark">(affiliate)</small></span>';
    if (chosen.route === 'interface') lis[lis.length - 1] += AFF.replace('{id}', 'usb-c-interface').replace('{t}', tx('Interface bekijken'));
    let last = tx('Tik op Start en sta microfoon toe.');
    if (VIEW[chosen.kind]) last += ' <span class="m">' + tx(chosen.kind === 'drum' ? 'Beat gaat vanzelf open.' : 'Synth gaat vanzelf open.') + '</span>';
    ol.innerHTML = lis.concat(last).map((h) => '<li>' + h + '</li>').join('');
    if (window.affLinks) affLinks(ol);
  }

  function chip(label, on, fn, more) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'devchip' + (more ? ' more' : ''); b.textContent = label;
    b.setAttribute('aria-pressed', on); b.onclick = fn;
    return b;
  }

  function meta(d) {
    const parts = [d.route === 'usb' ? 'USB-C' : tx('via interface')];
    if (SURE[d.sure] && d.route === 'usb') parts.push(tx(SURE[d.sure]));
    return parts.join(SEP);
  }

  function openList() {
    const q = $('devSearch'); q.value = ''; fill(''); $('devDlg').showModal();
  }
  function fill(q) {
    const list = $('devList'); list.innerHTML = '';
    const f = q.trim().toLowerCase();
    const hit = D.filter((d) => !f || (d.name + ' ' + d.short).toLowerCase().includes(f));
    [['usb', 'Direct via USB-C'], ['interface', 'Via een audio-interface']].forEach(([r, t]) => {
      const g = hit.filter((d) => d.route === r);
      if (!g.length) return;
      const h = document.createElement('p'); h.className = 'devgrp'; h.textContent = tx(t); list.appendChild(h);
      g.forEach((d) => {
        const b = document.createElement('button'); b.type = 'button';
        b.setAttribute('aria-pressed', chosen === d);
        const n = document.createElement('span'); n.textContent = d.name;
        const s = document.createElement('small'); s.textContent = meta(d);
        b.append(n, s);
        b.onclick = () => { chosen = d; save(); render(); $('devDlg').close(); };
        list.appendChild(b);
      });
    });
    const none = document.createElement('button'); none.type = 'button';
    none.textContent = tx('Geen van deze, of de microfoon');
    none.setAttribute('aria-pressed', !chosen);
    none.onclick = () => { chosen = null; save(); render(); $('devDlg').close(); };
    list.appendChild(none);
  }

  // Instellingen > Met welke apparaten werkt het?: lijsten uit dezelfde gegevens, met winkel-link als die is ingevuld
  function settingsLists() {
    const reg = window.affRegion ? window.affRegion() : 'all';
    [['devUsb', 'usb'], ['devIface', 'interface']].forEach(([id, r]) => {
      const ul = $(id); if (!ul) return;
      ul.innerHTML = '';
      D.filter((d) => d.route === r).forEach((d) => {
        const li = document.createElement('li');
        li.append(d.name);
        if (r === 'usb' && SURE[d.sure]) { const s = document.createElement('small'); s.textContent = ' (' + tx(SURE[d.sure]) + ')'; li.append(s); }
        const a = (window.AFFILIATES || []).find((x) => x.id === d.id), href = a && window.affUrl ? window.affUrl(a, reg) : '';
        if (href) {
          const l = document.createElement('a'); l.href = href; l.target = '_blank'; l.rel = 'noopener sponsored';
          l.className = 'shop'; l.textContent = tx('Bekijk in winkel'); li.append(' ', l);
          const box = $('affBox'); if (box) box.hidden = false;
        }
        ul.appendChild(li);
      });
    });
  }

  if ($('devSearch')) $('devSearch').oninput = (e) => fill(e.target.value);
  window.devOpenList = openList;
  if ($('devClose')) $('devClose').onclick = () => $('devDlg').close();
  render();
  settingsLists();
})();
