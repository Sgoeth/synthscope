// Advertentieblok voor de gidsen (/roland-s1/, /roland-t8/, /usb-c-setup/). Nooit in /app/ of op de startpagina.
// Staat uit. Aanzetten: enabled op true, en client + slot invullen uit je AdSense-account.
// Uit (of iets leeg) = er wordt niets geladen en het blok neemt geen ruimte in.
window.ADS = {
  enabled: false,
  client: '', // bijv. 'ca-pub-1234567890123456'
  slot: '',   // bijv. '1234567890' (een display-blok, responsive)
};

(function () {
  var c = window.ADS, el = document.querySelector('[data-adslot]');
  if (!el || !c.enabled || !c.client || !c.slot) return;
  var ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.setAttribute('data-ad-client', c.client);
  ins.setAttribute('data-ad-slot', c.slot);
  ins.setAttribute('data-ad-format', 'auto');
  ins.setAttribute('data-full-width-responsive', 'true');
  el.querySelector('.adbox').appendChild(ins);
  el.hidden = false;
  var s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(c.client);
  document.head.appendChild(s);
  (window.adsbygoogle = window.adsbygoogle || []).push({});
})();
