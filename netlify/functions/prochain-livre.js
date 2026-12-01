// Page /livre/prochain-livre (QR code du livre 1, Denis 01/12/2026) :
// range l'adresse dans la liste Brevo 35 « Livre 2 - prévenir de la sortie », et nulle part ailleurs.
// Un seul message est promis : ne jamais ajouter ces contacts à la newsletter.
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
      body: JSON.stringify({ email, listIds: [35], updateEnabled: true }),
    });
    if (r.ok) return { statusCode: 200, body: '{"ok":true}' };
    console.error('Brevo', r.status);
  }
  return { statusCode: 502, body: '{"erreur":"envoi"}' };
};
