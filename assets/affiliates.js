// Affiliate-links op één plek. Vul bij "url" je echte link in (bijv. van bol.com, Thomann of Amazon).
// Lege url = die link wordt nergens getoond. Staan alle url's leeg, dan verdwijnt het hele blokje.
// Gebruikt door: app (Instellingen > Met welke apparaten werkt het?), /usb-c-setup/ en de landingspagina.
window.AFFILIATES = [
  { id: 'usb-c-cable', url: '' },     // USB-C naar USB-C datakabel (geen oplaadkabel)
  { id: 'mini-mixer', url: '' },      // kleine mixer, voor S-1 + T-8 tegelijk
  { id: 'usb-c-interface', url: '' }, // USB-C audio-interface met 2 ingangen
  { id: 'roland-s1', url: '' },       // Roland S-1 (optioneel)
  { id: 'roland-t8', url: '' },       // Roland T-8 (optioneel)
];

// Zet de ingevulde links in een <ul>. labels = { id: [titel, toelichting] }.
// Geeft het aantal getoonde links terug, zodat de pagina het blok kan verbergen bij 0.
window.renderAffiliates = function (ul, labels) {
  let n = 0;
  for (const a of window.AFFILIATES) {
    if (!a.url || !labels[a.id]) continue;
    const li = document.createElement('li'), l = document.createElement('a'), b = document.createElement('span'), s = document.createElement('small');
    l.href = a.url; l.target = '_blank'; l.rel = 'noopener sponsored';
    b.textContent = labels[a.id][0]; s.textContent = labels[a.id][1] || '';
    l.append(b, s); li.append(l); ul.append(li); n++;
  }
  return n;
};
