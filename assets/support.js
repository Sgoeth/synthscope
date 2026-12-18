// Ko-fi: vul je Ko-fi-naam in (het stuk na ko-fi.com/), bijv. 'roweso'. Leeg = de knop staat nergens.
// Gebruikt door: app (onderaan Instellingen) en de voet van de site-pagina's. Geen script van Ko-fi zelf: alleen een gewone link.
window.SUPPORT = { kofi: '' };

window.renderSupport = function () {
  var k = (window.SUPPORT.kofi || '').trim().replace(/^https?:\/\/(www\.)?ko-fi\.com\//i, '').replace(/\/+$/, '');
  if (!k) return;
  document.querySelectorAll('[data-kofi]').forEach(function (box) {
    var a = box.querySelector('a');
    a.href = 'https://ko-fi.com/' + encodeURIComponent(k);
    a.target = '_blank'; a.rel = 'noopener';
    box.hidden = false;
  });
};
