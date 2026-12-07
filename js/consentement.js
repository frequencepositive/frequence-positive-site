/* Bandeau cookies de Fréquence Positive (Denis, 07/12/2026).
   Google Analytics ne se lance QUE si le visiteur clique « Accepter » (règle de la CNIL).
   Le choix est gardé 6 mois dans le navigateur, puis on redemande.
   Pour rouvrir le choix : un lien ou bouton avec l'attribut data-cookies (ex. page confidentialité, bas de page). */
(function () {
  var GA = 'G-B9Z4S5HD8J', CLE = 'fp-cookies', DUREE = 182 * 24 * 3600 * 1000;

  function lire() {
    try { var c = JSON.parse(localStorage.getItem(CLE) || 'null'); if (c && Date.now() - c.t < DUREE) return c.choix; } catch (e) {}
    return null;
  }
  function ecrire(choix) { try { localStorage.setItem(CLE, JSON.stringify({ choix: choix, t: Date.now() })); } catch (e) {} }

  var lance = false;
  function lancerGA() {
    if (lance) return; lance = true;
    window['ga-disable-' + GA] = false;
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', GA);
  }
  function couperGA() {
    window['ga-disable-' + GA] = true;
    // efface les cookies _ga déjà posés (sur ce domaine et le domaine principal)
    var h = location.hostname, doms = ['', h, '.' + h, '.' + h.split('.').slice(-2).join('.')];
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga/.test(n)) doms.forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : ''); });
    });
  }

  var CSS = '#fpck{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:440px;margin:0 auto 0 0;background:#fffdf9;color:#33403a;' +
    'border:1px solid rgba(47,90,76,.18);border-radius:18px;box-shadow:0 18px 40px -12px rgba(30,50,40,.45);padding:18px 18px 16px;font:500 15px/1.5 Figtree,Nunito,system-ui,sans-serif;text-align:left}' +
    '#fpck .fpck-h{display:flex;gap:14px;align-items:flex-start}#fpck .fpck-h img{width:78px;height:auto;flex:none;mix-blend-mode:multiply;margin:-4px 0 0 -4px;animation:fpckcroque 2.4s ease-in-out infinite}' +
    '@keyframes fpckcroque{0%,70%,100%{transform:rotate(0)}78%{transform:rotate(-5deg)}86%{transform:rotate(3deg)}}' +
    '@media(prefers-reduced-motion:reduce){#fpck .fpck-h img{animation:none}}' +
    '#fpck b{display:block;font:700 17px/1.3 "Young Serif",Fraunces,Georgia,serif;color:#2f5a4c;margin:0 0 6px}' +
    '#fpck p{margin:0 0 14px}#fpck a{color:#2f5a4c;font-weight:600;text-decoration:underline}' +
    '#fpck .fpck-b{display:flex;gap:10px}#fpck button{flex:1;font:700 15px Figtree,Nunito,system-ui,sans-serif;border-radius:12px;padding:12px 10px;cursor:pointer;border:1.5px solid #2f5a4c;margin:0}' +
    '#fpck .fpck-non{background:#fffdf9;color:#2f5a4c}#fpck .fpck-oui{background:#2f5a4c;color:#fff}' +
    '#fpck button:focus-visible{outline:3px solid #7b4a3a;outline-offset:2px}' +
    '@media(min-width:700px){#fpck{left:24px;bottom:24px}}@media print{#fpck{display:none}}';

  function ouvrir() {
    if (document.getElementById('fpck')) return;
    if (!document.getElementById('fpck-css')) { var st = document.createElement('style'); st.id = 'fpck-css'; st.textContent = CSS; document.head.appendChild(st); }
    var d = document.createElement('div'); d.id = 'fpck'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies de mesure d’audience');
    d.innerHTML = '<div class="fpck-h"><img src="/images/accueil/kiwi-cookie.webp" alt="Kiwi, notre petit panda, croque un cookie" width="241" height="360">' +
      '<div><b>Un petit cookie de mesure ?</b>' +
      '<p>Nous aimerions compter les visites avec Google Analytics, pour savoir quelles pages vous sont utiles. Si vous refusez, le site marche exactement pareil. ' +
      '<a href="/confidentialite.html#cookies">En savoir plus</a></p></div></div>' +
      '<div class="fpck-b"><button type="button" class="fpck-non">Refuser</button><button type="button" class="fpck-oui">Accepter</button></div>';
    document.body.appendChild(d);
    d.querySelector('.fpck-oui').onclick = function () { ecrire('oui'); d.remove(); lancerGA(); };
    d.querySelector('.fpck-non').onclick = function () { ecrire('non'); d.remove(); couperGA(); };
  }

  window.fpCookies = { ouvrir: ouvrir };
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cookies]');
    if (t) { e.preventDefault(); var x = document.getElementById('fpck'); if (x) x.remove(); ouvrir(); }
  });

  function demarrer() { var c = lire(); if (c === 'oui') lancerGA(); else if (c === null) ouvrir(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
