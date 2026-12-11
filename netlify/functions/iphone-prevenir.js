// Bouton « Être prévenu de la sortie sur iPhone » (accueil, /livre/appli, séance offerte) — Denis, 11/12/2026.
// Ajoute l'adresse SEULEMENT à la liste Brevo 40 « Appli iPhone - prévenir de la sortie (site) ».
// Promesse faite sur la page : un seul mail, le jour de la sortie iPhone ; pas de newsletter, pas de publicité.
// Donc : jamais la liste 11 (newsletter) ni aucune autre liste ici.
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Méthode refusée' };
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: '{"erreur":"demande"}' }; }
  if (d.piege) return { statusCode: 200, body: '{"ok":true}' }; // robots
  const email = (typeof d.email === 'string' ? d.email.trim().slice(0, 120) : '').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { statusCode: 400, body: '{"erreur":"email"}' };
  for (const cle of [process.env.brevo_api_key_newsletter, process.env.BREVO_API_KEY].filter(Boolean)) {
    const r = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ email, listIds: [40], updateEnabled: true }),
    });
    if (r.ok || r.status === 204) return { statusCode: 200, body: '{"ok":true}' };
    console.error('Brevo', r.status);
  }
  return { statusCode: 502, body: '{"erreur":"envoi"}' };
};
