// Formulaire du livre sur l'accueil (Denis, 15/12/2026) : « prévenez-moi quand le livre papier sort ».
// Ajoute l'adresse SEULEMENT à la liste Brevo 37 « Livre 1 - prévenir de la sortie (site) ».
// Promesse faite sur la page (Denis, 15/12/2026) : UN SEUL mail, le jour de la sortie du livre papier, rien d'autre.
// Donc : jamais la liste 11 (newsletter) ni aucune autre liste ici, et un seul envoi à cette liste.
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
      body: JSON.stringify({ email, listIds: [37], updateEnabled: true }),
    });
    if (r.ok || r.status === 204) return { statusCode: 200, body: '{"ok":true}' };
    console.error('Brevo', r.status);
  }
  return { statusCode: 502, body: '{"erreur":"envoi"}' };
};
