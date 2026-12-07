// Livre 1 numérique : appelée par la page /livre/merci au retour de Stripe (Denis, 07/12/2026).
// 1. Vérifie auprès de Stripe que le paiement est fait. 2. Donne la clé personnelle de lecture (lien à vie).
// 3. Une seule fois par achat (repère dans le paiement Stripe) : e-mail au lecteur, listes Brevo, alerte à Denis.
const crypto = require('crypto');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const SITE = 'https://frequence-positive.fr';
const LISTE_ACHETEURS = 'Livre 1 - acheteurs (auto)';   // créée toute seule à la première vente (dossier 1)
const LISTE_NEWSLETTER = 11;
const rep = (statusCode, o) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(o) });
const echapper = (s) => String(s || '').replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));

// La clé = l'identifiant du paiement + une signature. Seul le serveur sait signer (secret tiré de la clé Stripe).
const secret = () => crypto.createHash('sha256').update('fp-livre1|' + process.env.STRIPE_SECRET_KEY).digest();
const signer = (id) => crypto.createHmac('sha256', secret()).update(id).digest('base64url').slice(0, 24);
const cleDe = (sessionId) => `${sessionId}.${signer(sessionId)}`;

const mail = (prenom, lien) => {
  const p = (t) => `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;color:#2c2c2c;margin:0 0 18px">${t}</p>`;
  const bouton = (href, texte, fond) => `<a href="${href}" style="display:inline-block;background-color:${fond};color:#ffffff;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;text-decoration:none;padding:14px 30px;border-radius:50px;margin:5px">${texte}</a>`;
  const k = encodeURIComponent(lien.split('cle=')[1]);
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Votre livre</title></head>
<body style="margin:0;padding:0;background-color:#f5f0ea">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f0ea" style="background-color:#f5f0ea"><tr><td align="center" style="padding:0">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f0ea" style="max-width:600px;width:100%;background-color:#f5f0ea">
<tr><td bgcolor="#2f5a4c" style="background-color:#2f5a4c;padding:34px 22px;text-align:center">
<p style="margin:0 0 8px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#f3c98b;font-family:Arial,sans-serif">✦ Fréquence Positive · Votre livre</p>
<h1 style="margin:0;font-family:Georgia,serif;font-size:26px;font-weight:400;color:#f7f1e6;line-height:1.3">Tes affirmations positives, autrement</h1></td></tr>
<tr><td align="center" bgcolor="#f5f0ea" style="padding:26px 20px 0;background-color:#f5f0ea"><img src="${SITE}/livre/couverture.jpg" width="160" alt="La couverture du livre" style="display:block;margin:0 auto;width:160px;height:auto;border:0;border-radius:4px;box-shadow:0 10px 24px rgba(0,0,0,.25)"></td></tr>
<tr><td bgcolor="#f5f0ea" style="padding:28px 20px 24px;background-color:#f5f0ea">
${p(`Bonjour${prenom ? ' <strong>' + echapper(prenom) + '</strong>' : ''},`)}
${p('Merci d’avoir choisi notre livre. Le voici, en avant-première : vous pouvez le lire tout de suite, sur ordinateur, tablette ou téléphone.')}
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px"><tr><td align="center" bgcolor="#2f5a4c" style="background-color:#2f5a4c;border-radius:14px;padding:24px 16px">
${bouton(lien, 'Ouvrir mon livre', '#a07850')}
<p style="margin:14px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#dcebe4">Ce lien est à vous, pour toujours. Gardez ce mail.</p></td></tr></table>
${p('Vous préférez une liseuse, ou le papier ?')}
<p style="margin:0 0 22px;text-align:center">${bouton(`${SITE}/.netlify/functions/livre-fichier?cle=${k}&f=livre.epub`, 'Pour ma liseuse', '#3f7161')}${bouton(`${SITE}/.netlify/functions/livre-fichier?cle=${k}&f=livre.pdf`, 'Pour imprimer', '#3f7161')}</p>
${p('Le fichier « liseuse » s’ouvre sur Kobo et les autres liseuses. Sur iPhone, choisissez l’application Livres. Pour une Kindle, envoyez-le avec le service « Envoyer vers Kindle » d’Amazon. Sur téléphone, le plus simple reste le bouton « Ouvrir mon livre ».')}
${p(`Votre <strong>cahier d’exercices</strong> vous attend ici : <a href="${SITE}/livre/cahier" style="color:#7b4a3a">frequence-positive.fr/livre/cahier</a>. Et les <strong>cinq séances audio</strong> s’ouvrent depuis le livre, à la fin des chapitres concernés.`)}
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td bgcolor="#efe5d8" style="background-color:#efe5d8;border-radius:14px;padding:18px 20px">
<p style="margin:0;font-family:Arial,sans-serif;font-size:14.5px;color:#3D1F16;line-height:1.7">💡 <strong>Petit conseil :</strong> lisez les chapitres dans l’ordre, à votre rythme, et faites les exercices. C’est avec eux que vous aurez, à la fin, des phrases vraiment à vous.</p></td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px"><tr>
<td style="padding-right:12px;vertical-align:middle"><img src="${SITE}/emails/kiwi-signature.png" width="48" height="43" alt="Kiwi" style="display:block;width:48px;height:43px;border:0"></td>
<td style="vertical-align:middle"><p style="margin:0;font-family:Georgia,serif;font-style:italic;font-size:15px;line-height:1.45;color:#7b4a3a">Bonne lecture,<br><strong>L’équipe Fréquence Positive</strong></p></td></tr></table>
</td></tr>
<tr><td bgcolor="#2f5a4c" style="background-color:#2f5a4c;padding:22px 20px;text-align:center">
<p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;color:#dcebe4">Une question ? <a href="mailto:hello@frequence-positive.fr" style="color:#f3c98b;text-decoration:none">hello@frequence-positive.fr</a></p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:11px;line-height:1.6;color:#b9d2c7">Vous recevez ce mail suite à votre achat sur frequence-positive.fr.<br>Ce livre est un outil de bien-être, il ne remplace pas un professionnel de santé.</p></td></tr>
</table></td></tr></table></body></html>`;
};

async function brevo(chemin, methode, corps, cle = process.env.BREVO_API_KEY) {
  return fetch('https://api.brevo.com/v3' + chemin, {
    method: methode, headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' },
    body: corps ? JSON.stringify(corps) : undefined,
  });
}

async function listeAcheteurs() {
  const r = await brevo('/contacts/lists?limit=50&sort=desc', 'GET');
  if (r.ok) { const l = (await r.json()).lists || []; const t = l.find((x) => x.name === LISTE_ACHETEURS); if (t) return t.id; }
  const c = await brevo('/contacts/lists', 'POST', { name: LISTE_ACHETEURS, folderId: 1 });
  if (c.ok) return (await c.json()).id;
  console.error('Brevo liste', c.status, await c.text());
  return null;
}

async function premiereFois(session, email, prenom, lien) {
  // 1. le livre, par e-mail
  const m = await brevo('/smtp/email', 'POST', {
    sender: { id: 3 }, to: [{ email, ...(prenom ? { name: prenom } : {}) }], replyTo: { email: 'hello@frequence-positive.fr' },
    subject: 'Votre livre « Tes affirmations positives, autrement » 📖', htmlContent: mail(prenom, lien), tags: ['livre1-achat'],
  });
  if (!m.ok) console.error('Brevo mail', m.status, await m.text());

  // 2. les listes : acheteurs (pour ne plus leur proposer le livre, et leur demander un avis à la sortie) + newsletter si cochée
  const liste = await listeAcheteurs();
  const listes = [liste, session.metadata.newsletter === 'oui' ? LISTE_NEWSLETTER : null].filter(Boolean);
  if (listes.length) {
    for (const k of [process.env.brevo_api_key_newsletter, process.env.BREVO_API_KEY].filter(Boolean)) {
      const c = await brevo('/contacts', 'POST', { email, listIds: listes, updateEnabled: true, ...(prenom ? { attributes: { PRENOM: prenom } } : {}) }, k);
      if (c.ok) break;
      console.error('Brevo contact', c.status, await c.text());
    }
  }

  // 3. l'alerte à Denis (même voie que les commandes de séances)
  if (process.env.RESEND_API_KEY) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Frequence Positive <onboarding@resend.dev>', to: ['denismagine06@gmail.com'],
        subject: `📖 Livre vendu — ${prenom || email} — 4,99 €`,
        text: `Un livre numérique vient d’être acheté sur le site.\n\nPrénom : ${prenom || '—'}\nE-mail : ${email}\nNewsletter : ${session.metadata.newsletter}\nAccord CGV : ${session.metadata.accord_cgv}\nMail du livre : ${m.ok ? 'envoyé' : 'ERREUR, à renvoyer à la main'}\nLien du lecteur : ${lien}`,
      }),
    }).catch((e) => console.error('Resend', e));
  }
  return m.ok;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return rep(405, { erreur: 'methode' });
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch { return rep(400, { erreur: 'demande' }); }
  const id = typeof d.session_id === 'string' ? d.session_id.trim() : '';
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) return rep(400, { erreur: 'session' });
  try {
    const session = await stripe.checkout.sessions.retrieve(id, { expand: ['payment_intent'] });
    if (!session || session.metadata.produit !== 'livre1') return rep(404, { erreur: 'achat' });
    if (session.payment_status !== 'paid') return rep(202, { attente: true });   // la page réessaie
    const email = ((session.customer_details && session.customer_details.email) || session.customer_email || '').toLowerCase();
    const prenom = session.metadata.prenom || '';
    const cle = cleDe(id), lien = `${SITE}/livre/lire?cle=${encodeURIComponent(cle)}`;

    const pi = session.payment_intent;
    if (pi && pi.metadata.livre_envoye !== 'oui') {
      // on pose le repère AVANT l'envoi : un deuxième appel en même temps n'enverra pas un second mail
      await stripe.paymentIntents.update(pi.id, { metadata: { livre_envoye: 'oui' } });
      const ok = await premiereFois(session, email, prenom, lien);
      if (!ok) await stripe.paymentIntents.update(pi.id, { metadata: { livre_envoye: 'erreur mail' } });
    }
    const masque = email.replace(/^(.{2}).*(@.*)$/, '$1…$2');
    return rep(200, { cle, prenom, email: masque });
  } catch (e) {
    console.error('livre-acces', e);
    return rep(500, { erreur: 'serveur' });
  }
};
