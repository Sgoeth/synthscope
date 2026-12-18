// Affiliate-links op één plek, per land. Vul je echte links in (bol, Amazon, Thomann, Gear4music ...).
// Per link kies je een url per regio. Lege regio = valt terug op "all". Is ook "all" leeg, dan zien bezoekers
// uit die regio deze link niet. Zijn alle links leeg, dan verdwijnt het hele blok.
//
// Regio's:  nl = Nederland + België     de = Duitsland, Oostenrijk, Zwitserland
//           fr = Frankrijk              es = Spanje             it = Italië
//           pt = Portugal               br = Brazilië           jp = Japan
//           uk = VK + Ierland           us = VS + Canada        all = iedereen anders
//
// De regio komt uit de taal- en landinstelling van de browser (bijv. nl-BE, pt-BR), niet uit de taal
// die iemand in de app kiest: het gaat om de winkel die bij hem in de buurt levert.
// Gebruikt door: app (+ knop rechtsboven > Hulp en spullen, plus losse links bij de stappen en bij geen geluid), /usb-c-setup/, /devices/ en de landingspagina.
// De eerste vijf zijn accessoires en de S-1/T-8; daaronder één regel per apparaat uit assets/devices.js.
window.AFFILIATES = [
  { id: 'usb-c-cable', // USB-C naar USB-C datakabel (geen oplaadkabel)
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'mini-mixer', // kleine mixer, voor S-1 + T-8 tegelijk
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'usb-c-interface', // USB-C audio-interface met 2 ingangen
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-s1', // Roland S-1 (optioneel)
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-t8', // Roland T-8 (optioneel)
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },

  // ---- apparaten (zelfde id's als assets/devices.js). Verschijnen in de app-lijst en op /devices/ ----
  { id: 'roland-aira', // Roland J-6, E-4, P-6
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'elektron-digitakt', // Elektron Digitakt, Digitakt II
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'te-ep133', // Teenage Engineering EP-133 K.O. II, EP-40, EP-1320
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-sp404mk2', // Roland SP-404MKII
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-mc', // Roland MC-101, MC-707
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-sh4d', // Roland SH-4d
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'elektron-digitone2', // Elektron Digitone II, Syntakt
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'elektron-digitone', // Elektron Digitone
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'te-op1field', // Teenage Engineering OP-1 field
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'te-opxy', // Teenage Engineering OP-XY, OP-Z
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'polyend', // Polyend Tracker+, Play+
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'akai-mpc', // Akai MPC One, MPC Live II
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'roland-tr8s', // Roland TR-8S, TR-6S
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'korg-volca', // Korg volca
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'korg-drumlogue', // Korg drumlogue
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'novation-circuit', // Novation Circuit Tracks, Circuit Rhythm
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'behringer-td3', // Behringer TD-3, RD-6, RD-9
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
  { id: 'arturia-freak', // Arturia MicroFreak, MiniFreak
    url: { nl: '', de: '', fr: '', es: '', it: '', pt: '', br: '', jp: '', uk: '', us: '', all: '' } },
];

// ---- hieronder hoef je niets aan te passen ----

// Land (uit nl-BE, pt-BR ...) of anders taal -> regio
window.affRegion = function () {
  var COUNTRY = { NL: 'nl', BE: 'nl', DE: 'de', AT: 'de', CH: 'de', LI: 'de', FR: 'fr', LU: 'fr', MC: 'fr', ES: 'es',
    IT: 'it', PT: 'pt', BR: 'br', JP: 'jp', GB: 'uk', IE: 'uk', US: 'us', CA: 'us' };
  var LANG = { nl: 'nl', de: 'de', fr: 'fr', es: 'es', it: 'it', pt: 'pt', ja: 'jp' };
  var list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
  for (var i = 0; i < list.length; i++) { // eerst een land zoeken
    var m = /-([A-Za-z]{2})\b/.exec(list[i] || '');
    if (m) { var c = m[1].toUpperCase(); return COUNTRY[c] || 'all'; }
  }
  var l = (list[0] || '').slice(0, 2).toLowerCase(); // geen land: taal gebruiken
  return LANG[l] || (l === 'en' ? 'us' : 'all');
};

// url voor deze bezoeker: eigen regio, anders "all". Een gewone tekst-url geldt voor iedereen.
window.affUrl = function (a, region) {
  if (typeof a.url === 'string') return a.url;
  return (a.url && (a.url[region] || a.url.all)) || '';
};

// Zet de links in een <ul>. labels = { id: [titel, toelichting] }. Geeft het aantal links terug (0 = blok verbergen).
window.renderAffiliates = function (ul, labels) {
  var n = 0, region = window.affRegion();
  ul.setAttribute('data-region', region);
  window.AFFILIATES.forEach(function (a) {
    var href = window.affUrl(a, region);
    if (!href || !labels[a.id]) return;
    var li = document.createElement('li'), l = document.createElement('a'), b = document.createElement('span'), s = document.createElement('small');
    l.href = href; l.target = '_blank'; l.rel = 'noopener sponsored';
    b.textContent = labels[a.id][0]; s.textContent = labels[a.id][1] || '';
    l.append(b, s); li.append(l); ul.append(li); n++;
  });
  return n;
};

// Losse links in de pagina: <a data-aff="usb-c-cable" hidden>tekst</a>. Krijgt de juiste url voor deze bezoeker,
// of blijft verborgen. Een element met data-aff-box verdwijnt als er niets in zichtbaar is.
window.affLinks = function (root) {
  root = root || document;
  var region = window.affRegion(), n = 0;
  root.querySelectorAll('a[data-aff]').forEach(function (a) {
    var it = null;
    window.AFFILIATES.forEach(function (x) { if (x.id === a.getAttribute('data-aff')) it = x; });
    var href = it ? window.affUrl(it, region) : '';
    if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener sponsored'; a.hidden = false; n++; }
    else { a.removeAttribute('href'); a.hidden = true; }
  });
  root.querySelectorAll('[data-aff-box]').forEach(function (b) { b.hidden = !b.querySelector('a[data-aff]:not([hidden])'); });
  return n;
};
