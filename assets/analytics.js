// Bezoekersteller: Cloudflare Web Analytics. Gratis, geen cookies, dus geen cookiebanner nodig.
// Zet hier de token uit Cloudflare (Web Analytics > Add a site > sgoeth.github.io > "Manage site": het stukje bij "token").
// Die token is niet geheim: hij staat straks gewoon in de pagina. Leeg = er wordt niets geladen of geteld.
window.ANALYTICS = { cfToken: '' };
(function () {
  var t = (window.ANALYTICS.cfToken || '').trim();
  if (!t || location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: t }));
  document.head.appendChild(s);
})();
