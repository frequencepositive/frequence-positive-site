/* Bouton « iPhone » tant que l'appli n'est pas sur l'App Store (Denis, 11/12/2026).
   Tout élément [data-iphone] ouvre une petite fenêtre : adresse e-mail -> un seul mail le jour de la sortie.
   data-iphone="tu" : tutoiement (pages du livre) ; sinon vouvoiement. Fonction : /.netlify/functions/iphone-prevenir */
(function () {
  var css = '.ip-fond{position:fixed;inset:0;background:rgba(20,30,26,.55);display:flex;align-items:center;justify-content:center;padding:18px;z-index:2147483647}' +
    '.ip-boite{background:#fffdf9;color:#1f2a25;max-width:420px;width:100%;border-radius:18px;padding:26px 22px 20px;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:inherit;text-align:left;position:relative}' +
    '.ip-boite h2{font-size:1.3rem;margin:0 0 8px;line-height:1.25;color:#1f2a25}' +
    '.ip-boite p{margin:0 0 12px;line-height:1.5;font-size:.98rem;color:#33423b}' +
    '.ip-boite input[type=email]{width:100%;box-sizing:border-box;padding:12px 14px;border:1.5px solid #86a598;border-radius:12px;font-size:1rem;margin:4px 0 12px;font-family:inherit}' +
    '.ip-boite button.ip-ok{width:100%;padding:13px;border:0;border-radius:12px;background:#2f5a4c;color:#fff;font-weight:700;font-size:1rem;cursor:pointer;font-family:inherit}' +
    '.ip-boite button.ip-ok:disabled{opacity:.6;cursor:default}' +
    '.ip-promesse{font-size:.86rem!important;background:#eef5f1;border-radius:10px;padding:10px 12px;margin-top:14px!important}' +
    '.ip-fermer{position:absolute;top:8px;right:10px;background:none;border:0;font-size:1.6rem;line-height:1;color:#5f6c65;cursor:pointer;padding:6px}' +
    '.ip-erreur{color:#a33!important;font-size:.9rem!important}.ip-piege{position:absolute;left:-9999px}' +
    '[data-iphone]{cursor:pointer!important}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function textes(tu) {
    return tu ? {
      titre: 'Tu as un iPhone ?',
      intro: 'L’application arrive bientôt sur iPhone. Laisse ton adresse : nous t’écrirons le jour où elle sera disponible.',
      champ: 'Ton adresse e-mail',
      bouton: 'Me prévenir',
      promesse: 'Un seul mail, le jour de la sortie sur iPhone. Ton adresse ne servira qu’à ça : pas de publicité, pas de newsletter, aucun autre mail.',
      merci: 'C’est noté, merci ! Tu recevras un seul mail, le jour où l’application sera disponible sur iPhone.',
      erreurEmail: 'Vérifie ton adresse e-mail.',
      erreur: 'Petit souci d’envoi. Réessaie dans un instant.'
    } : {
      titre: 'Vous avez un iPhone ?',
      intro: 'L’application arrive bientôt sur iPhone. Laissez votre adresse : nous vous écrirons le jour où elle sera disponible.',
      champ: 'Votre adresse e-mail',
      bouton: 'Me prévenir',
      promesse: 'Un seul mail, le jour de la sortie sur iPhone. Votre adresse ne servira qu’à ça : pas de publicité, pas de newsletter, aucun autre mail.',
      merci: 'C’est noté, merci ! Vous recevrez un seul mail, le jour où l’application sera disponible sur iPhone.',
      erreurEmail: 'Vérifiez votre adresse e-mail.',
      erreur: 'Petit souci d’envoi. Réessayez dans un instant.'
    };
  }

  function ouvrir(tu) {
    var t = textes(tu);
    var fond = document.createElement('div'); fond.className = 'ip-fond';
    fond.innerHTML = '<div class="ip-boite" role="dialog" aria-modal="true" aria-labelledby="ip-titre">' +
      '<button class="ip-fermer" type="button" aria-label="Fermer">×</button>' +
      '<h2 id="ip-titre"></h2><p class="ip-intro"></p>' +
      '<form novalidate><label><span class="ip-lab"></span><input type="email" name="email" autocomplete="email" maxlength="120" required></label>' +
      '<input class="ip-piege" type="text" name="piege" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="ip-ok" type="submit"></button><p class="ip-erreur" role="alert" hidden></p></form>' +
      '<p class="ip-promesse"></p></div>';
    var q = function (s) { return fond.querySelector(s); };
    q('#ip-titre').textContent = t.titre; q('.ip-intro').textContent = t.intro; q('.ip-lab').textContent = t.champ;
    q('.ip-ok').textContent = t.bouton; q('.ip-promesse').textContent = t.promesse;
    function fermer() { fond.remove(); document.removeEventListener('keydown', echap); }
    function echap(e) { if (e.key === 'Escape') fermer(); }
    document.addEventListener('keydown', echap);
    q('.ip-fermer').onclick = fermer;
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
    q('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = q('input[type=email]').value.trim(), err = q('.ip-erreur');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = t.erreurEmail; err.hidden = false; return; }
      err.hidden = true; q('.ip-ok').disabled = true;
      fetch('/.netlify/functions/iphone-prevenir', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, piege: q('.ip-piege').value }) })
        .then(function (r) { if (!r.ok) throw 0; q('form').outerHTML = '<p><strong></strong></p>'; fond.querySelector('strong').textContent = t.merci; })
        .catch(function () { err.textContent = t.erreur; err.hidden = false; q('.ip-ok').disabled = false; });
    });
    document.body.appendChild(fond);
    q('input[type=email]').focus();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-iphone]');
    if (!el) return;
    e.preventDefault();
    ouvrir(el.getAttribute('data-iphone') === 'tu');
  });
  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('[data-iphone]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ouvrir(el.getAttribute('data-iphone') === 'tu'); }
  });
})();
