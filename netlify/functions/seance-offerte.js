// Séance offerte contre l'adresse e-mail (page seance-offerte.html, Denis 30/11/2026).
// 1. Envoie le lien de la séance (Brevo). 2. Range le contact : liste « Séance offerte » seulement si la case facultative
//    est cochée (sinon l'adresse ne sert qu'à ce mail). Rien d'autre n'est envoyé sans accord.
const LISTE = Number(process.env.BREVO_LISTE_SEANCE_OFFERTE || 36);   // Brevo 36 « Séance offerte - Je suis assez » (créée le 02/12/2026)
const LIEN = 'https://frequence-positive.fr/seance-offerte?ecoute=1';
const nettoyer = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');
const echapper = (s) => s.replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
const rep = (statusCode, o) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });

const mail = (prenom) => {
  // Habillage des mails FP : fonds posés partout (sinon Gmail en mode sombre affiche le mail sur fond noir)
  const p = (t) => `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#2c2c2c;margin:0 0 18px">${t}</p>`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Votre séance offerte</title></head>
<body style="margin:0;padding:0;background-color:#f5f0ea">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f0ea" style="background-color:#f5f0ea"><tr><td align="center" style="padding:0">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f0ea" style="max-width:600px;width:100%;background-color:#f5f0ea">
<tr><td bgcolor="#3D1F16" style="background-color:#3D1F16;padding:36px 22px;text-align:center">
<p style="margin:0 0 8px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#C8A882;font-family:Arial,sans-serif">✦ Fréquence Positive · Séance offerte</p>
<h1 style="margin:0;font-family:Georgia,serif;font-size:27px;font-weight:400;color:#f0e8dd;line-height:1.3">Je suis assez</h1>
<div style="width:40px;height:1px;background:#C8A882;margin:18px auto 0"></div></td></tr>
<tr><td align="center" bgcolor="#f5f0ea" style="padding:26px 20px 0;background-color:#f5f0ea"><img src="https://frequence-positive.fr/emails/kiwi-appli.jpg" width="170" alt="Kiwi, le petit panda de Fréquence Positive" style="display:block;margin:0 auto;width:170px;max-width:55%;height:auto;border:0;border-radius:16px"></td></tr>
<tr><td bgcolor="#f5f0ea" style="padding:28px 20px 24px;background-color:#f5f0ea">
${p(`Bonjour <strong>${echapper(prenom)}</strong>,`)}
${p('Voici votre séance offerte, <strong>« Je suis assez »</strong> : cinq minutes pour vous parler avec plus de confiance. Installez-vous au calme, avec un casque si vous en avez un.')}
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px"><tr><td align="center" bgcolor="#3D1F16" style="background-color:#3D1F16;border-radius:14px;padding:26px 20px">
<a href="${LIEN}" style="display:inline-block;background-color:#a07850;color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;text-decoration:none;padding:16px 40px;border-radius:50px">Écouter la séance</a>
<p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#e9dccb">5 minutes, avec la voix de Max</p></td></tr></table>
${p('Gardez ce mail : vous pourrez la réécouter aussi souvent que vous le souhaitez.')}
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td bgcolor="#efe5d8" style="background-color:#efe5d8;border-radius:14px;padding:18px 20px">
<p style="margin:0;font-family:Arial,sans-serif;font-size:14.5px;color:#3D1F16;line-height:1.7">💡 <strong>Petit conseil :</strong> ajoutez <strong>hello@frequence-positive.fr</strong> à vos contacts. Si ce mail était dans vos spams, touchez « Ce n'est pas un spam ». Nos prochains messages arriveront ainsi au bon endroit.</p></td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px"><tr>
<td style="padding-right:12px;vertical-align:middle"><img src="https://frequence-positive.fr/emails/kiwi-signature.png" width="48" height="43" alt="Kiwi" style="display:block;width:48px;height:43px;border:0"></td>
<td style="vertical-align:middle"><p style="margin:0;font-family:Georgia,serif;font-style:italic;font-size:15px;line-height:1.45;color:#7b4a3a">Avec beaucoup de gratitude,<br><strong>L’équipe Fréquence Positive</strong></p></td></tr></table>
</td></tr>
<tr><td bgcolor="#3D1F16" style="background-color:#3D1F16;padding:22px 20px;text-align:center">
<p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;color:#c9bdb0"><a href="mailto:hello@frequence-positive.fr" style="color:#C8A882;text-decoration:none">hello@frequence-positive.fr</a></p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:11px;line-height:1.6;color:#9c8f83">Vous recevez ce mail car vous avez demandé cette séance sur frequence-positive.fr.<br>Cette séance est un outil de bien-être, elle ne remplace pas un professionnel de santé.</p></td></tr>
</table></td></tr></table></body></html>`;
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return rep(405, { erreur: 'methode' });
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch { return rep(400, { erreur: 'demande' }); }
  if (nettoyer(d.piege, 10)) return rep(200, { ok: true });   // robots
  const email = nettoyer(d.email, 120).toLowerCase(), prenom = nettoyer(d.prenom, 60);
  if (!prenom || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return rep(400, { erreur: 'champs' });
  const source = (nettoyer(d.source, 40).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'direct');
  const telephone = ['Android', 'iPhone'].includes(d.telephone) ? d.telephone : 'Autre';
  const cle = process.env.BREVO_API_KEY;
  if (!cle) { console.error('BREVO_API_KEY manquante'); return rep(500, { erreur: 'reglage' }); }
  const brevo = (chemin, corps) => fetch('https://api.brevo.com/v3' + chemin, {
    method: 'POST', headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(corps),
  });

  const r = await brevo('/smtp/email', {
    sender: { id: 3 }, to: [{ email, name: prenom }], replyTo: { email: 'hello@frequence-positive.fr' },
    subject: 'Votre séance offerte : « Je suis assez » 🌿', htmlContent: mail(prenom), tags: ['seance-offerte', 'source-' + source],   // la source (lien suivi /l/…) : compteur par source dans Agent OS
  });
  if (!r.ok) { console.error('Brevo mail', r.status, await r.text()); return rep(502, { erreur: 'envoi' }); }

  if (d.accord === true && LISTE) {
    // Même ordre de clés que la page du livre (prochain-livre.js) : la clé « newsletter » a le droit d'écrire les contacts
    for (const k of [process.env.brevo_api_key_newsletter, cle].filter(Boolean)) {
      const c = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST', headers: { 'api-key': k, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ email, attributes: { PRENOM: prenom, TYPE_TELEPHONE: telephone }, listIds: [LISTE], updateEnabled: true }),
      });
      if (c.ok) break;
      console.error('Brevo contact', c.status, await c.text());
    }
  }
  return rep(200, { ok: true });
};
